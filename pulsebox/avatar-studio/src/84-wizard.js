/* ==========================================================================
   Step-by-step creator: Boy or girl -> Body -> Clothes -> Hair -> Face -> Extras -> Finish.
   It uses the same pickers as the full studio, one step at a time, with Back / Next.
   Boy or girl only picks a starting look (hair, face, outfit); every option stays open to everyone,
   and nothing about it is saved in the avatar.
   ========================================================================== */
const WIZ = [
  { id: 'w-start', name: 'Boy or girl', icon: 'body', subs: [['gender', 'Boy or girl']] },
  { id: 'w-body', name: 'Body', icon: 'body', subs: [['skin', 'Skin tone'], ['height', 'Height'], ['build', 'Body type'], ['prop', 'Head size']] },
  { id: 'w-clothes', name: 'Clothes', icon: 'outfit', subs: [['outfit', 'Outfits'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['shoes', 'Shoes']] },
  { id: 'w-hair', name: 'Hair', icon: 'hair', subs: [['hair', 'Hairstyle']] },
  { id: 'w-face', name: 'Face', icon: 'face', subs: [['shape', 'Face shape'], ['eyes', 'Eyes'], ['eyeColor', 'Eye colour'], ['brows', 'Brows'], ['nose', 'Nose'], ['mouth', 'Mouth'], ['beard', 'Facial hair'], ['freckles', 'Freckles'], ['expr', 'Expression']] },
  { id: 'w-extras', name: 'Extras', icon: 'hat', subs: [['hat', 'Hats'], ...ACC_SLOTS.map(([k, n]) => ['acc:' + k, n])] },
  { id: 'w-finish', name: 'Finish', icon: 'bg', subs: [['bg', 'Background'], ['frame', 'Frame']] },
];
/* the starting looks: only a first draft, changed freely in the next steps */
const GENDER = {
  boy: { name: 'Boy', hair: 'textured-crop', eyes: 'classic', brows: 'straight', mouth: 'lips-smile', outfit: 'denim-classic' },
  girl: { name: 'Girl', hair: 'long-wavy', eyes: 'lashes', brows: 'feathered', mouth: 'lips-full', top: ['tee', '#ff8fc4'], bottom: ['slim-jeans', '#2459d6'], shoes: ['sneakers', '#f4f5f7'] },
};
function applyGender(cfg, g) {
  const p = GENDER[g]; if (!p) return cfg;
  applyPick(cfg, 'hair', p.hair);
  for (const k of ['eyes', 'brows', 'mouth']) if (assetOf(k, p[k])) cfg.face[k] = p[k];
  if (p.outfit) applyOutfit(cfg, outfitOf(p.outfit));
  else applyOutfit(cfg, { top: p.top, bottom: p.bottom, shoes: p.shoes });
  cfg.hat = { id: null, c1: null, c2: null };
  return cfg;
}
const wizOn = () => ST.wiz != null;
const wizStep = () => WIZ[ST.wiz];
function wizHeader() {
  const s = wizStep(), n = WIZ.length;
  return `<div class="wiz-head"><div class="wiz-top"><span class="wiz-n">Step ${ST.wiz + 1} of ${n}</span><b class="wiz-name">${esc(s.name)}</b></div>
    <ol class="wiz-dots" aria-label="Steps">${WIZ.map((w, i) => `<li class="${i < ST.wiz ? 'done' : i === ST.wiz ? 'on' : ''}"><button data-act="wgo" data-v="${i}" ${i > ST.wiz && !ST.gender ? 'disabled' : ''} title="${esc(w.name)}" aria-label="Step ${i + 1}: ${esc(w.name)}"${i === ST.wiz ? ' aria-current="step"' : ''}>${ico(w.icon)}<span>${esc(w.name)}</span></button></li>`).join('')}</ol></div>`;
}
function wizActions() {
  const last = ST.wiz === WIZ.length - 1;
  return `<button class="btn ghost" data-act="wback" id="wBack"${ST.wiz === 0 ? ' disabled' : ''}>${ico('undo')}<span>Back</span></button>
    <button class="btn ghost icon" data-act="undo" id="undoBtn" title="Undo" aria-label="Undo">${ico('undo')}</button>
    <button class="btn ghost icon" data-act="redo" id="redoBtn" title="Redo" aria-label="Redo">${ico('redo')}</button>
    <button class="btn" data-act="wrandom" title="Surprise me: random choices for this step">${ico('dice')}<span>Surprise me</span></button>
    <button class="btn pri" data-act="wnext" id="wNext"${ST.wiz === 0 && !ST.gender ? ' disabled' : ''}>${last ? ico('save') + '<span>Finish</span>' : '<span>Next</span>' + ico('next')}</button>`;
}
function genderPanel() {
  const tiles = Object.entries(GENDER).map(([k, g]) => { const c = applyGender(JSON.parse(JSON.stringify(ST.cur)), k); return tile('g-' + k, g.name, lazyThumb('outfit', c), ST.gender === k, '', 'gender', k); }).join('');
  return `<div class="wiz-intro"><h2>Let's make your avatar</h2><p class="dim">Pick one to start. You can change everything in the next steps, and every hairstyle and outfit is open to everyone.</p></div><div class="grid big2">${tiles}</div>`;
}
/* the sections of the avatar each step owns, for "Surprise me" (random only inside the step) */
const WIZ_LOCKS = { 'w-body': ['skin', 'body'], 'w-clothes': ['clothes'], 'w-hair': ['hair'], 'w-face': ['face', 'expr'], 'w-extras': ['hat', 'acc'], 'w-finish': ['bg', 'frame'] };
function wizRandom() {
  const keep = WIZ_LOCKS[wizStep().id]; if (!keep) return;
  const all = LOCKS.map(l => l[0]), locks = all.filter(k => !keep.includes(k));
  edit(c => Object.assign(c, randomConfig(c, locks, policy())), 'random');
}
function wizGo(i) {
  ST.wiz = clamp(i, 0, WIZ.length - 1); ST.cat = wizStep().id; ST.sub = null; ST.group = 'All';
  $('#wizActions').innerHTML = wizActions(); renderCats(); renderPanel(true); renderStage();
  const p = $('#panel'); if (p) p.scrollTop = 0;
}
async function wizFinish() {
  const b = $('#wNext'); if (b) b.disabled = true;
  const r = await saveAvatar(); if (b) b.disabled = false;
  if (!r.ok) return toast(esc(r.msg), 'warn');
  if (window.AV_SITE) { siteDone(); return; }
  ST.wiz = null; ST.gender = null; ST.cat = 'body'; ST.sub = null; $('#page-studio').innerHTML = ''; startStudioUi($('#page-studio')); studioRefresh('save');
  modal(`<div class="done-pop">${pic(ME(), 140)}<h3>Your avatar is ready!</h3><p class="dim">It's now your profile picture. You can change it any time from your profile.</p><div class="mrow"><button class="btn pri" data-act="mclose">Done</button></div></div>`);
}
