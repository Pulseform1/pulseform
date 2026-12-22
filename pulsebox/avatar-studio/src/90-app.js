/* ==========================================================================
   The page: header (clearly labelled development preview), three pages
   (Studio, Profile preview, Dev panel), toasts and a modal.
   ========================================================================== */
const PAGES = [['studio', 'Studio'], ['preview', 'Profile preview'], ['dev', 'Dev panel']];
function headerChip() { return `<span class="hd-chip" title="Your profile picture">${pic(ME(), 34)}</span>`; }
function startStudio() {
  loadState();
  document.body.classList.toggle('no-motion', !ST.player.prefs.anim);
  $('#app').innerHTML = `<div class="devbar" role="note"><b>DEVELOPMENT PREVIEW</b><span>Pulseform Avatar Studio · not connected to Pulseform accounts or the live site · saves stay in this browser</span></div>
  <header class="hd"><span class="brand"><span class="mark"><svg viewBox="0 0 24 24"><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></svg></span><span class="word">Avatar <b>Studio</b></span><span class="badge">Dev preview</span></span>
    <nav class="pages" aria-label="Pages">${PAGES.map(([k, n]) => `<a href="#${k}" data-page="${k}">${n}</a>`).join('')}</nav><span id="hdChip"></span></header>
  <main><div id="page-studio" class="page"></div><div id="page-preview" class="page" hidden></div><div id="page-dev" class="page" hidden></div></main>
  <div id="toasts" aria-live="polite"></div><div id="modal" hidden></div>`;
  buildStudioPage();
  document.addEventListener('click', e => {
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
