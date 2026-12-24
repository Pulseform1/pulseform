/* ==========================================================================
   The page: header (clearly labelled development preview), three pages
   (Studio, Profile preview, Dev panel), toasts and a modal.
   ========================================================================== */
const PAGES = [['studio', 'Studio'], ['preview', 'Profile preview'], ['dev', 'Dev panel']];
function headerChip() { return `<span class="hd-chip" title="Your profile picture">${pic(ME(), 34)}</span>`; }
/* the studio inside Pulsebox: no dev bar or dev pages, a close button, and a message to the page when the avatar is saved */
function sitePost(msg) { try { window.parent.postMessage(msg, location.origin); } catch (e) { /* opened on its own */ } }
function siteDone() { sitePost({ pbx: 'avatar-done' }); sitePost({ pbx: 'save' }); }
/* avatars saved before the sharper site picture get it redrawn from their saved look (?upgrade=1: the home page does this
   in a hidden frame; opening the studio does it too). Nothing else about the avatar changes. */
async function siteUpgrade(quiet) {
  const P = ST.player; if (!P.cfg || (P.pfp && P.pfp.iv === ICON_V && P.pfp.icon)) { if (!quiet) sitePost({ pbx: 'avatar-icon', ok: false }); return; }
  try { P.pfp = Object.assign({}, P.pfp, { icon: await svgToIcon(pfpSvg(P.cfg, { shape: 'circle', size: 512, anim: false }), 216), iv: ICON_V }); savePlayer(); sitePost({ pbx: 'avatar-icon', ok: true }); sitePost({ pbx: 'save' }); }
  catch (e) { console.warn('picture', e); if (!quiet) sitePost({ pbx: 'avatar-icon', ok: false }); }
}
/* ?render=1: a hidden frame that draws other players' avatars for the leaderboard. It gets their saved choices, checks them like
   any other avatar (unknown things are dropped, admin items only for admins) and answers with small pictures */
function startRender() {
  const all = allIds(), adm = new Set([...all, ...EXCLUSIVE_IDS(), ...OWNER_IDS()]); let q = Promise.resolve();
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== window.parent || !e.data || e.data.pbx !== 'avatar-render') return;
    for (const it of (e.data.list || []).slice(0, 120)) q = q.then(async () => {
      try { const key = String(it.name || '').toLowerCase().replace(/[^a-z0-9]/g, ''), cfg = validateConfig(it.cfg, { owned: ADMIN_NAMES.includes(key) ? adm : all, disabled: new Set() }).cfg;
        sitePost({ pbx: 'avatar-rendered', k: it.k, icon: await svgToIcon(pfpSvg(cfg, { shape: 'circle', size: 512, anim: false }), 176) });
      } catch (x) { sitePost({ pbx: 'avatar-rendered', k: it.k, icon: '' }); }
      await new Promise(r => setTimeout(r, 0));
    });
  });
  sitePost({ pbx: 'avatar-render-ready' });
}
function startSite() {
  document.body.classList.add('site');
  $('#app').innerHTML = `<header class="hd site-hd"><span class="brand"><span class="mark"><svg viewBox="0 0 24 24"><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></svg></span><span class="word">${ST.wiz != null ? 'Create your <b>avatar</b>' : 'Edit your <b>avatar</b>'}</span></span>
    <button class="btn ghost icon site-x" data-site="close" aria-label="Close" title="Close">${ico('x')}</button></header>
  <main><div id="page-studio" class="page"></div></main><div id="toasts" aria-live="polite"></div><div id="modal" hidden></div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-site=close]'); if (b) sitePost({ pbx: 'avatar-close' }); const m = e.target.closest('#modal [data-act=mclose]'); if (m) closeModal(); });
  startStudioUi($('#page-studio'));
}
function startStudio() {
  if (AV_SITE && new URLSearchParams(location.search).get('render')) return startRender();
  /* admins are known by username: ask before loading, so their admin-only items aren't swapped out of a saved avatar */
  if (!startStudio.asked && needAdminCheck()) { startStudio.asked = true; adminCheck().finally(startStudio); return; }
  loadState();
  /* ?wizard=1: the step-by-step creator (the site opens it for players who have no avatar yet) */
  const q0 = new URLSearchParams(location.search);
  if (q0.get('wizard') || (!ST.player.cfg && !q0.get('full'))) { ST.wiz = 0; ST.cat = WIZ[0].id; ST.cur = ST.player.cfg ? JSON.parse(JSON.stringify(ST.player.cfg)) : defaultConfig(); ST.dirty = false; }
  if (AV_SITE && q0.get('upgrade')) return siteUpgrade();
  if (AV_SITE) { siteUpgrade(true); return startSite(); }
  document.body.classList.toggle('no-motion', !ST.player.prefs.anim);
  $('#app').innerHTML = `<div class="devbar" role="note"><b>DEVELOPMENT PREVIEW</b><span>Pulsebox Avatar Studio · not connected to Pulsebox accounts or the live site · saves stay in this browser</span></div>
  <header class="hd"><span class="brand"><span class="mark"><svg viewBox="0 0 24 24"><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></svg></span><span class="word">Avatar <b>Studio</b></span><span class="badge">Dev preview</span></span>
    <nav class="pages" aria-label="Pages"><button class="wiz-try" data-wiz="start" title="Try the step-by-step creator new players get on the Pulsebox home page">Step by step</button>${PAGES.map(([k, n]) => `<a href="#${k}" data-page="${k}">${n}</a>`).join('')}</nav><span id="hdChip"></span></header>
  <main><div id="page-studio" class="page"></div><div id="page-preview" class="page" hidden></div><div id="page-dev" class="page" hidden></div></main>
  <div id="toasts" aria-live="polite"></div><div id="modal" hidden></div>`;
  buildStudioPage();
  document.addEventListener('click', e => {
    if (e.target.closest('[data-wiz=start]')) { ST.wiz = 0; ST.cat = WIZ[0].id; ST.sub = null; ST.gender = null; ST.hist = []; ST.fut = []; ST.cur = defaultConfig(); ST.dirty = false; if (location.hash && location.hash !== '#studio') location.hash = '#studio'; $('#page-studio').innerHTML = ''; buildStudioPage(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.closest('#page-preview') || b.closest('#modal')) {
      if (b.dataset.act === 'report') openReport(b.dataset.v);
      else if (b.dataset.act === 'sendreport') sendReport(b.dataset.v);
      else if (b.dataset.act === 'mclose') closeModal();
      else if (b.dataset.act === 'dl') downloadPic(b.dataset.v);
      else if (b.dataset.act === 'wipeyes') { try { localStorage.removeItem(KEY_P); localStorage.removeItem(KEY_A); } catch (e) { /* storage blocked */ } location.reload(); }
    } else if (b.closest('#page-dev')) devAct(b.dataset.act, b.dataset.v, b);
  });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  $('#page-dev').addEventListener('change', devChange);
  $('#page-dev').addEventListener('input', e => { if (e.target.id === 'assetQ') renderAssetList(); });
  addEventListener('hashchange', route); route();
}
function buildStudioPage() {
  const el = $('#page-studio');
  if (!ST.admin.feature && !isAdmin()) { el.innerHTML = `<section class="closed card"><h2>Avatars are switched off</h2><p class="dim">An admin has turned the avatar feature off, so profile pictures show initials for now. (Switch to Admin in the Dev panel to turn it back on.)</p></section>`; return; }
  if (!$('#studio', el)) startStudioUi(el); else studioRefresh();
  if (!ST.admin.feature) toast('Avatars are switched off for players. You are seeing the studio as an admin.', 'info');
}
function route() {
  const k = (location.hash || '#studio').slice(1), page = PAGES.some(p => p[0] === k) ? k : 'studio';
  for (const [p] of PAGES) { $('#page-' + p).hidden = p !== page; }
  $$('.pages a').forEach(a => a.setAttribute('aria-current', a.dataset.page === page ? 'page' : 'false'));
  if (page === 'preview') previewRefresh(); else if (page === 'dev') devRefresh(); else buildStudioPage();
  $('#hdChip').innerHTML = headerChip(); window.scrollTo(0, 0);
}
function appRefresh() { const el = $('#page-studio'); el.innerHTML = ''; route(); }
/* keep the header picture current */
const _studioRefresh = studioRefresh;
studioRefresh = function (why) { _studioRefresh(why); const h = $('#hdChip'); if (h) h.innerHTML = headerChip(); };
