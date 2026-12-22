/* ==========================================================================
   Dev panel: test unlocks, seasonal events, resets and reports as a player,
   and (as a simulated admin) moderate avatars, disable assets globally and
   switch the whole feature on or off. Admin tools only render and only act
   when the role is admin; in production that check happens on the server.
   ========================================================================== */
const isAdmin = () => ST.admin.role === 'admin';
const UNLOCK_GROUPS = () => {
  const all = CATS.flatMap(c => AV.items[c].filter(isLockable));
  const out = COLLECTIONS.map(col => ({ key: 'season:' + col.id, name: col.name + ' collection', col, items: all.filter(i => i.season === col.id) }));
  for (const [k, n] of Object.entries(UNLOCK_KINDS)) out.push({ key: 'kind:' + k, name: n, items: all.filter(i => !i.season && i.unlock && i.unlock.kind === k) });
  return out.filter(g => g.items.length);
};
function miniThumb(it) {
  const c = JSON.parse(JSON.stringify(myShown()));
  const sub = it.cat === 'acc' ? 'acc:' + it.slot : it.cat;
  applyPick(c, sub, it.id);
  return `<span class="mt">${thumbSvg(sub, c)}</span>`;
}
function devHtml() {
  const A = ST.admin, P = ST.player, groups = UNLOCK_GROUPS(), nLock = groups.reduce((n, g) => n + g.items.length, 0), nOwned = P.owned.length;
  const counts = CATS.map(c => [c, AV.items[c].length]);
  let h = `<section class="devp" id="dev">
  <div class="card dev-head"><div><h2>Dev panel</h2><p class="dim">Test tools for this preview. Everything is stored in this browser only.</p></div>
    <div class="seg" role="group" aria-label="Role"><button data-act="role" data-v="player" class="${isAdmin() ? '' : 'on'}">${ico('user')}Player</button><button data-act="role" data-v="admin" class="${isAdmin() ? 'on' : ''}">${ico('shield')}Admin (simulated)</button></div></div>
  <div class="dev-grid">
  <div class="card"><h3>Cosmetic unlocks <span class="dim">${nOwned} / ${nLock} owned</span></h3>
    <p class="dim">Most options are free. These are earned through play, achievements, discovering games, milestones, challenges and seasonal events. No money, no random paid rewards, no new currency.</p>
    <div class="mrow"><button class="btn ghost" data-act="unlockall">Unlock all</button><button class="btn ghost" data-act="lockall">Remove all unlocks</button></div>
    ${groups.map(gr => `<details class="ug"${gr.col ? ' open' : ''}><summary><b>${esc(gr.name)}</b> <span class="dim">${gr.items.filter(i => owns(i.cat, i.id)).length}/${gr.items.length}</span>${gr.col ? `<span class="tag ${A.collections[gr.col.id] ? 'live' : ''}">${A.collections[gr.col.id] ? 'Event active' : 'Event off'}</span>` : ''}</summary>
      ${gr.col ? `<p class="dim">${esc(gr.col.blurb)}${A.collections[gr.col.id] ? '' : ' Turn the event on (admin) to earn these.'}</p><div class="mrow"><button class="btn ghost" data-act="claim" data-v="${gr.col.id}"${A.collections[gr.col.id] ? '' : ' disabled'}>Take part in the event (earn all ${gr.items.length})</button></div>` : ''}
      <div class="ulist">${gr.items.map(it => `<div class="urow">${miniThumb(it)}<span><b>${esc(it.name)}</b><small>${esc(it.unlock ? it.unlock.label : (COLL_BY[it.season] || {}).name + ' event')} · ${esc(it.cat)}</small></span>
        ${isExclusive(it) ? `<span class="tag ${owns(it.cat, it.id) ? 'live' : ''}">${owns(it.cat, it.id) ? 'Yours' : 'Admin only'}</span>` : `<button class="btn sm ${owns(it.cat, it.id) ? 'ghost' : ''}" data-act="own" data-v="${it.cat}:${it.id}">${owns(it.cat, it.id) ? 'Remove' : 'Unlock'}</button>`}</div>`).join('')}</div></details>`).join('')}
  </div>
  <div class="card"><h3>Your avatar data</h3>
    <p class="dim">The config (what you picked) is saved separately from the rendered picture, so the avatar can always be edited later. Version ${CFG_VERSION}.</p>
    <div class="kv"><span>Saved</span><b>${P.savedAt ? new Date(P.savedAt).toLocaleString() : 'not yet'}</b><span>Config size</span><b>${P.cfg ? JSON.stringify(P.cfg).length + ' bytes' : '-'}</b><span>Stored pictures</span><b>${P.pfp ? 'circle 256, square 256, icon 64 (PNG)' : 'none yet'}</b></div>
    <textarea readonly rows="9" aria-label="Saved config">${esc(JSON.stringify(P.cfg || ST.cur, null, 1))}</textarea>
    <div class="mrow"><button class="btn ghost" data-act="tamper">Test the validator with a tampered config</button></div><div id="tamperOut"></div>
    <h3>Resets</h3><div class="mrow"><button class="btn ghost" data-act="resetme">Reset my avatar</button><button class="btn ghost" data-act="reportme">Report my own avatar (test)</button><button class="btn ghost danger" data-act="wipe">Clear all preview data</button></div>
    <h3>Motion</h3><div class="mrow"><label class="tg"><input type="checkbox" data-pref="anim"${P.prefs.anim ? ' checked' : ''}> Animated frames (also off when your device asks for reduced motion)</label><label class="tg"><input type="checkbox" data-pref="bodyBg"${P.prefs.bodyBg ? ' checked' : ''}> Background behind the full-body preview</label></div>
    <h3>Catalogue</h3><div class="cnt">${counts.map(([c, n]) => `<span><b>${n}</b>${c}</span>`).join('')}<span><b>${Object.keys(PATTERNS).length}</b>patterns</span></div>
  </div>`;
  if (isAdmin()) {
    const open = A.reports.filter(r => r.status === 'open'), done = A.reports.filter(r => r.status !== 'open').slice(-6).reverse();
    h += `<div class="card admin"><h3>${ico('shield')} Feature switch</h3><label class="tg big"><input type="checkbox" data-admin="feature"${A.feature ? ' checked' : ''}> Avatars enabled across Pulsebox</label><p class="dim">Off: every profile picture falls back to a plain initial, and the studio is closed to players.</p>
      <h3>Seasonal collections</h3>${COLLECTIONS.map(c => `<label class="tg"><input type="checkbox" data-coll="${c.id}"${A.collections[c.id] ? ' checked' : ''}> ${esc(c.name)} <span class="dim">(${CATS.reduce((n, k) => n + AV.items[k].filter(i => i.season === c.id).length, 0)} items)</span></label>`).join('')}
      <p class="dim">Players keep seasonal items they have unlocked after an event ends.</p></div>
    <div class="card admin"><h3>${ico('star')} Exclusive items</h3>
      <p class="dim">Only accounts you choose can wear these. Everyone else sees them locked and can never save them; in production the server checks this too.</p>
      <div class="ulist">${EXCLUSIVE_IDS().map(k => { const it = assetOf(...k.split(':')); return `<div class="urow">${miniThumb(it)}<span><b>${esc(it.name)}</b><small>${esc(it.cat)}</small></span></div>`; }).join('')}</div>
      <p class="dim">${ico('lock')} The <b>All-black suit</b> set (jacket, trousers, shoes) is locked to your account only. It is never part of a grant, so no admin can give it to anyone else.</p>
      <h4>Who has them</h4>${[['me', 'You'], ...DEMO_USERS.map(([id, n]) => [id, n])].filter(([id]) => (A.grants[id] || []).length).map(([id, n]) => `<div class="urow"><span class="pic circle" style="--s:40px">${pic(id === 'me' ? ME() : demoUser(id), 40)}</span><span><b>${esc(n)}</b><small>${(A.grants[id] || []).length} exclusive items</small></span>${id === 'me' ? '' : `<button class="btn sm ghost" data-act="wearsuit" data-v="${id}">Dress in a suit</button>`}<button class="btn sm ghost" data-act="revoke" data-v="${id}">Take back</button></div>`).join('') || '<p class="dim">Nobody yet.</p>'}
      <div class="mrow"><select id="grantWho" aria-label="Give to">${[['me', 'You'], ...DEMO_USERS.map(([id, n]) => [id, n + ' (your friend, for testing)'])].map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select><button class="btn" data-act="grant">Give all exclusive items</button></div></div>
    <div class="card admin"><h3>${ico('flag')} Reported avatars <span class="dim">${open.length} open</span></h3>
      ${open.length ? open.map(r => reportRow(r, true)).join('') : '<p class="dim">No open reports. Use the flag on the example leaderboard (Profile preview) to send one.</p>'}
      ${done.length ? `<h4>Recently handled</h4>${done.map(r => reportRow(r, false)).join('')}` : ''}</div>
    <div class="card admin span2"><h3>${ico('eye')} Assets <span class="dim">${A.disabled.length} disabled</span></h3>
      <p class="dim">Disable any asset everywhere at once: it disappears from the studio and from randomizing, and avatars already wearing it show a safe default until the player picks something else. Locked items can be previewed here before release.</p>
      <div class="mrow"><input type="search" id="assetQ" placeholder="Search assets" aria-label="Search assets"><select id="assetCat" aria-label="Category">${['all', ...CATS, 'pattern'].map(c => `<option value="${c}">${c}</option>`).join('')}</select><label class="tg"><input type="checkbox" id="assetOff"> Disabled only</label></div>
      <div class="alist" id="alist"></div></div>`;
  } else h += `<div class="card admin muted"><h3>${ico('shield')} Admin tools</h3><p class="dim">Moderation, the asset switches, seasonal events and the feature switch are for admins. Switch the role above to Admin (simulated) to test them. In production these permissions are checked by the server, not the page.</p></div>`;
  return h + '</div></section>';
}
function reportRow(r, openRow) {
  const u = r.user === 'me' ? ME() : demoUser(r.user), reason = (REPORT_REASONS.find(x => x[0] === r.reason) || [, r.reason])[1];
  const used = assetsIn(r.cfg);
  return `<div class="rrow"><span class="pic circle" style="--s:56px">${pfpSvg(shown(r.cfg), { size: 128, anim: false })}</span><div><b>${esc(u.name)}</b> <span class="dim">#${r.id} · ${new Date(r.at).toLocaleString()}</span><br><small>${esc(reason)}</small>${openRow ? '' : `<br><small class="tag">${esc(r.status)}</small>`}</div>
    ${openRow ? `<div class="ract"><button class="btn sm ghost" data-act="rdismiss" data-v="${r.id}">Dismiss</button><button class="btn sm" data-act="rreset" data-v="${r.id}">Reset avatar</button>
      <select data-rdisable="${r.id}" aria-label="Disable an asset from this avatar"><option value="">Disable an asset...</option>${used.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></div>` : ''}</div>`;
}
function assetsIn(cfg) {
  const out = [], add = (cat, id) => { const it = id && assetOf(cat, id); if (it) out.push([cat + ':' + id, cat + ' · ' + it.name]); };
  add('hair', cfg.hair && cfg.hair.id); add('top', cfg.top && cfg.top.id); add('bottom', cfg.bottom && cfg.bottom.id); add('shoes', cfg.shoes && cfg.shoes.id); add('hat', cfg.hat && cfg.hat.id);
  for (const [s] of ACC_SLOTS) add('acc', cfg.acc && cfg.acc[s] && cfg.acc[s].id);
  add('bg', cfg.bg && cfg.bg.id); add('frame', cfg.frame && cfg.frame.id); add('expr', cfg.face && cfg.face.expr); add('mouth', cfg.face && cfg.face.mouth);
  if (cfg.top && cfg.top.pat) out.push(['pattern:' + cfg.top.pat, 'pattern · ' + (PATTERNS[cfg.top.pat] || {}).name]);
  return out;
}
function renderAssetList() {
  const el = $('#alist'); if (!el) return;
  const q = ($('#assetQ').value || '').toLowerCase(), cat = $('#assetCat').value, off = $('#assetOff').checked;
  let rows = [];
  for (const c of CATS) if (cat === 'all' || cat === c) for (const it of AV.items[c]) rows.push([c, it]);
  if (cat === 'all' || cat === 'pattern') for (const p of Object.values(PATTERNS)) rows.push(['pattern', { id: p.id, name: p.name, cat: 'pattern' }]);
  rows = rows.filter(([c, it]) => (!q || (it.name + ' ' + it.id + ' ' + (it.group || '') + ' ' + c).toLowerCase().includes(q)) && (!off || ST.admin.disabled.includes(c + ':' + it.id)));
  const shownRows = rows.slice(0, 120);
  el.innerHTML = shownRows.map(([c, it]) => { const k = c + ':' + it.id, d = ST.admin.disabled.includes(k);
    return `<div class="arow${d ? ' off' : ''}">${c === 'pattern' ? '<span class="mt"></span>' : miniThumb(it)}<span><b>${esc(it.name)}</b><small>${esc(c)} · ${esc(it.id)}${isLockable(it) ? ' · locked: ' + esc(it.unlock ? it.unlock.label : (COLL_BY[it.season] || {}).name) : ''}</small></span><button class="btn sm ${d ? '' : 'ghost'}" data-act="toggleasset" data-v="${k}">${d ? 'Enable' : 'Disable'}</button></div>`; }).join('') +
    (rows.length > shownRows.length ? `<p class="dim">${rows.length - shownRows.length} more: narrow the search.</p>` : '') + (rows.length ? '' : '<p class="dim">Nothing matches.</p>');
}
function devRefresh() { const el = $('#page-dev'); if (el && !el.hidden) { const y = el.scrollTop; el.innerHTML = devHtml(); renderAssetList(); el.scrollTop = y; } }
function devAct(act, v, el) {
  const P = ST.player, A = ST.admin, admin = () => { if (!isAdmin()) { toast('Admins only.', 'warn'); return false; } return true; };
  switch (act) {
    case 'role': A.role = v; saveAdmin(); devRefresh(); break;
    case 'own': { if (isExclusive(assetOf(...v.split(':')))) return toast('Exclusive items can only be given by an admin (Admin tools below).', 'warn'); const i = P.owned.indexOf(v); if (i >= 0) P.owned.splice(i, 1); else P.owned.push(v); savePlayer(); devRefresh(); studioRefresh(); break; }
    case 'unlockall': P.owned = [...new Set(CATS.flatMap(c => AV.items[c].filter(i => isLockable(i) && !isExclusive(i)).map(i => c + ':' + i.id)).concat(ST.admin.grants.me || []))]; savePlayer(); devRefresh(); studioRefresh(); toast('Every cosmetic unlocked for testing.'); break;
    case 'lockall': P.owned = (ST.admin.grants.me || []).slice(); savePlayer(); devRefresh(); studioRefresh(); toast('Unlocks removed. Saved avatars keep showing safe defaults for anything locked.'); break;
    case 'claim': { if (!A.collections[v]) return toast('That event is not active.', 'warn'); for (const c of CATS) for (const it of AV.items[c]) if (it.season === v && !P.owned.includes(c + ':' + it.id)) P.owned.push(c + ':' + it.id); savePlayer(); devRefresh(); studioRefresh(); toast(`${ico('check')} ${esc(COLL_BY[v].name)} items earned. They stay yours after the event.`, 'ok'); break; }
    case 'tamper': {
      const bad = JSON.parse(JSON.stringify(P.cfg || ST.cur));
      bad.hair = { id: 'uploaded-image.png', c1: '#123456' }; bad.top = { id: (bad.top || {}).id, c1: 'url(javascript:alert(1))', pat: 'my-own-pattern' }; bad.acc = Object.assign({}, bad.acc, { eyes: { id: 'definitely-not-real' } }); bad.text = 'any words here'; bad.face = Object.assign({}, bad.face, { eyeColor: '#ff0000' });
      const lockedIt = CATS.flatMap(c => AV.items[c].filter(isLockable)).find(it => !owns(it.cat, it.id) && ['hat', 'bg', 'frame'].includes(it.cat)); if (lockedIt) bad[lockedIt.cat] = { id: lockedIt.id };
      const r = validateConfig(bad, policy());
      $('#tamperOut').innerHTML = `<div class="tamper"><b>${r.problems.length} problems caught, all replaced with safe values:</b><ul>${r.problems.map(p => `<li>${esc(p)}</li>`).join('')}<li>unknown field "text": dropped (configs only carry approved ids and palette colours)</li></ul></div>`; break; }
    case 'resetme': P.cfg = null; P.pfp = null; P.savedAt = 0; ST.cur = defaultConfig(); ST.hist = []; ST.fut = []; ST.dirty = false; savePlayer(); devRefresh(); studioRefresh(); toast('Your avatar is back to the starting look.'); break;
    case 'reportme': openReport('me'); break;
    case 'wipe': modal(`<h3>Clear all preview data?</h3><p class="dim">This deletes your avatar, unlocks, reports and admin switches in this browser. It cannot be undone.</p><div class="mrow"><button class="btn ghost" data-act="mclose">Cancel</button><button class="btn danger" data-act="wipeyes">Clear everything</button></div>`); break;
    case 'rdismiss': case 'rreset': {
      if (!admin()) return; const r = A.reports.find(x => x.id === +v); if (!r) return;
      if (act === 'rreset') { if (r.user === 'me') { P.cfg = defaultConfig(); P.pfp = null; ST.cur = defaultConfig(); ST.dirty = false; savePlayer(); saveAvatar().then(() => { studioRefresh(); previewRefresh(); }); toast('Your avatar was reset by an admin (test).', 'info'); } else A.users[r.user] = defaultConfig(); r.status = 'avatar reset'; }
      else r.status = 'dismissed';
      saveAdmin(); PFP_CACHE.clear(); devRefresh(); break; }
    case 'grant': case 'revoke': {
      if (!admin()) return; const who = act === 'grant' ? ($('#grantWho') || {}).value : v; if (!who) return;
      const ids = EXCLUSIVE_IDS();
      if (act === 'grant') A.grants[who] = ids.slice(); else delete A.grants[who];
      if (who === 'me') { P.owned = P.owned.filter(k => !ids.includes(k)).concat(act === 'grant' ? ids : []); savePlayer(); }
      saveAdmin(); PFP_CACHE.clear(); devRefresh(); studioRefresh();
      toast(act === 'grant' ? `${ico('check')} Exclusive items given to ${esc(who === 'me' ? 'you' : demoUser(who).name)}.` : 'Exclusive items taken back. Anyone wearing them shows a normal outfit again.', 'ok'); break; }
    case 'wearsuit': {
      if (!admin()) return; const u = A.users[v]; if (!u) return;
      u.top = { id: 'suit-classic', c1: '#363c45', c2: '#c81e3a', pat: '' }; u.bottom = { id: 'suit-trousers', c1: '#363c45', pat: '' }; u.shoes = { id: 'dress-shoes', c1: '#1a1d23', c2: '#5a3f2a' };
      saveAdmin(); PFP_CACHE.clear(); devRefresh(); toast(`${esc(demoUser(v).name)} is wearing a suit. Check the Profile preview.`, 'ok'); break; }
    case 'toggleasset': {
      if (!admin()) return; const i = A.disabled.indexOf(v); if (i >= 0) A.disabled.splice(i, 1); else A.disabled.push(v);
      saveAdmin(); PFP_CACHE.clear(); renderAssetList(); const head = $('.admin.span2 h3 .dim'); if (head) head.textContent = A.disabled.length + ' disabled'; studioRefresh(); break; }
  }
}
function devChange(e) {
  const t = e.target, A = ST.admin;
  if (t.dataset.pref) { ST.player.prefs[t.dataset.pref] = t.checked; savePlayer(); PFP_CACHE.clear(); studioRefresh(); document.body.classList.toggle('no-motion', !ST.player.prefs.anim); }
  else if (t.dataset.admin === 'feature') { if (!isAdmin()) return; A.feature = t.checked; saveAdmin(); PFP_CACHE.clear(); appRefresh(); toast(A.feature ? 'Avatars switched on.' : 'Avatars switched off: initials everywhere, studio closed to players.'); }
  else if (t.dataset.coll) { if (!isAdmin()) return; A.collections[t.dataset.coll] = t.checked; saveAdmin(); devRefresh(); studioRefresh(); }
  else if (t.dataset.rdisable && t.value) { if (!isAdmin()) return; if (!A.disabled.includes(t.value)) A.disabled.push(t.value); const r = A.reports.find(x => x.id === +t.dataset.rdisable); if (r) r.status = 'asset disabled: ' + t.value; saveAdmin(); PFP_CACHE.clear(); devRefresh(); studioRefresh(); toast('Asset disabled everywhere.'); }
  else if (t.id === 'assetCat' || t.id === 'assetOff') renderAssetList();
}
