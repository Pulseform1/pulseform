/* ==========================================================================
   The studio: live preview on one side, categories and options on the other
   (stacked on phones). Every change re-renders immediately; undo/redo keep
   the full history of this session.
   ========================================================================== */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ICONS = {
  body: 'M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 21v-4a6 6 0 0 1 12 0v4', face: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 10h.01M15 10h.01M8.5 14.5c1.9 2 5.1 2 7 0',
  expr: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 9l2 1M16 9l-2 1M8 15c2.5-2 5.5-2 8 0', hair: 'M5 13c0-5 3-9 7-9s7 4 7 9M5 13c1-3 4-5 7-5s6 2 7 5M8 20c-2-2-3-4-3-7M16 20c2-2 3-4 3-7',
  outfit: 'M7 2l-3 2 1.5 3L7 6v5h10V6l1.5 1L20 4l-3-2c-1 1.5-2.5 2-5 2S8 3.5 7 2zM7 12h10l.8 10h-3.3L12 15l-2.5 7H6.2z', top: 'M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3c-1 2-2 3-4 3S9 6 8 4z', bottom: 'M7 3h10l1 18h-4l-2-11-2 11H6z', shoes: 'M3 16c0-3 1-6 3-6h3l2 3 7 1c2 0 3 1 3 3v1H3z',
  hat: 'M4 16h16M6 16c0-5 2.7-9 6-9s6 4 6 9M3 16c3 2 15 2 18 0', acc: 'M7 12a3 3 0 1 0 0 .01M17 12a3 3 0 1 0 0 .01M10 12h4M3 11l1-1M21 11l-1-1',
  bg: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4', frame: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z',
  next: 'M5 12h14M13 6l6 6-6 6', spin: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', redo: 'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3', dice: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z', unlock: 'M7 11V8a5 5 0 0 1 9.6-2M6 11h12v9H6z',
  zin: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6', zout: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6', compare: 'M12 3v18M5 7h4v10H5zM15 7h4v10h-4z',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14', check: 'M5 12l5 5 9-10', flag: 'M5 21V4M5 4h11l-2 4 2 4H5', x: 'M6 6l12 12M18 6L6 18', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  user: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c1-4 4-6 8-6s7 2 8 6', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
};
const ico = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ''}"/></svg>`;

const TABS = [
  { id: 'body', name: 'Body', subs: [['skin', 'Skin tone'], ['build', 'Build'], ['height', 'Height'], ['prop', 'Proportions'], ['shape', 'Face shape'], ['def', 'Definition'], ['ears', 'Ears']] },
  { id: 'face', name: 'Face', subs: [['eyes', 'Eyes'], ['eyeColor', 'Eye colour'], ['brows', 'Brows'], ['nose', 'Nose'], ['mouth', 'Mouth'], ['beard', 'Facial hair'], ['detail', 'Details'], ['freckles', 'Freckles']] },
  { id: 'expr', name: 'Expression', subs: [['expr', 'Expression']] },
  { id: 'hair', name: 'Hair', subs: [['hair', 'Hairstyle']] },
  { id: 'outfit', name: 'Outfits', subs: [['outfit', 'Matching outfits']] },
  { id: 'top', name: 'Tops', subs: [['top', 'Tops']] },
  { id: 'bottom', name: 'Bottoms', subs: [['bottom', 'Bottoms']] },
  { id: 'shoes', name: 'Shoes', subs: [['shoes', 'Shoes']] },
  { id: 'hat', name: 'Hats', subs: [['hat', 'Hats & headwear']] },
  { id: 'acc', name: 'Accessories', subs: ACC_SLOTS.map(([k, n]) => ['acc:' + k, n]) },
  { id: 'bg', name: 'Background', subs: [['bg', 'Background']] },
  { id: 'frame', name: 'Frame', subs: [['frame', 'Frame']] },
];
/* which crop of the avatar each picker shows in its tiles */
const HEAD_SUBS = ['ears', 'hair', 'hat', 'acc:eyes', 'acc:face', 'acc:ear', 'acc:float'], UPPER_SUBS = ['acc:neck', 'acc:wrist', 'acc:back'];
const THUMB_VIEW = { outfit: 'full', build: 'full', height: 'full', prop: 'full', def: 'head', beard: 'head', skin: 'head', shape: 'head', ears: [70, 110, 160, 160], eyes: 'face', brows: 'face', nose: 'face', mouth: 'face', detail: 'face', freckles: 'face', expr: 'head',
  hair: [45, 5, 310, 310], top: 'torso', bottom: 'legs', shoes: [110, 500, 180, 100], hat: [70, 0, 260, 260],
  'acc:eyes': 'face', 'acc:face': 'face', 'acc:ear': [80, 120, 240, 160], 'acc:neck': [80, 190, 240, 220], 'acc:wrist': [40, 330, 320, 170], 'acc:back': [20, 160, 360, 360], 'acc:pet': [100, 330, 300, 280], 'acc:float': [20, 0, 360, 360] };

function subCat(sub) { return sub.startsWith('acc:') ? 'acc' : sub; }
function curSel(sub) {
  const c = ST.cur;
  if (sub.startsWith('acc:')) return c.acc[sub.slice(4)] || null;
  if (BODY_KEYS[sub]) return { id: (c.body || {})[sub] };
  if (FACE_KEYS[sub] || sub === 'shape') return { id: c.face[sub] };
  if (sub === 'expr' || sub === 'detail') return { id: c.face[sub] };
  if (sub === 'skin') return { id: c.skin };
  return c[sub] || null;
}
/* apply one option to a config (used for real edits and for the tile previews) */
function applyPick(cfg, sub, id) {
  const cat = subCat(sub), it = id ? assetOf(cat, id) : null;
  if (sub === 'skin') cfg.skin = id;
  else if (BODY_KEYS[sub]) { cfg.body = cfg.body || {}; cfg.body[sub] = id; }
  else if (FACE_KEYS[sub]) cfg.face[sub] = id;
  else if (sub.startsWith('acc:')) { const slot = sub.slice(4), old = cfg.acc[slot]; cfg.acc[slot] = it ? { id, c1: old && it.colors.length && palOf(it).includes(old.c1) ? old.c1 : it.def.c1 || null, c2: old && it.colors.length > 1 && palOf(it).includes(old.c2) ? old.c2 : it.def.c2 || null } : null; }
  else if (sub === 'hat' && !it) cfg.hat = { id: null, c1: null, c2: null };
  else if (it) {
    const old = cfg[sub] || {}, pal = palOf(it);
    /* keep the colours the player chose when the new item can use them */
    const r = { id, c1: it.colors.length && old.c1 && pal.includes(old.c1) ? old.c1 : it.def.c1 || null, c2: it.colors.length > 1 && old.c2 && pal.includes(old.c2) ? old.c2 : it.def.c2 || null };
    if (sub === 'top' || sub === 'bottom') r.pat = old.pat && (it.pats || []).includes(old.pat) ? old.pat : (it.def.pat || '');
    if (sub === 'frame') r.anim = old.anim !== false;
    cfg[sub] = r;
  }
  return cfg;
}
/* thumbnails are cached by exactly what they show, so a pick in the same category reuses every tile */
const THUMBS = new Map();
function thumbCached(sub, cfg) {
  const k = sub + '|' + ST.shape + '|' + ST.admin.disabled.length + '|' + JSON.stringify(cfg);
  let v = THUMBS.get(k); if (v == null) { v = thumbSvg(sub, cfg); THUMBS.set(k, v); if (THUMBS.size > 900) THUMBS.delete(THUMBS.keys().next().value); }
  return v;
}
let PEND = [], pendJob = 0;
/* a tile whose thumbnail is not cached yet gets a placeholder; the queue fills them a few per frame so the page stays responsive */
function lazyThumb(sub, cfg) {
  const k = sub + '|' + ST.shape + '|' + ST.admin.disabled.length + '|' + JSON.stringify(cfg), v = THUMBS.get(k);
  if (v != null) return v;
  PEND.push([sub, cfg]); return `<i class="ph" data-pend="${PEND.length - 1}"></i>`;
}
function fillThumbs() {
  const job = ++pendJob, list = PEND; PEND = [];
  const step = n => { if (job !== pendJob) return; const t0 = performance.now(); let i = n;
    for (; i < list.length && (i - n < 2 || performance.now() - t0 < 12); i++) { const el = document.querySelector(`#panel [data-pend="${i}"]`); if (el) el.outerHTML = thumbCached(list[i][0], list[i][1]); }
    if (i < list.length) requestAnimationFrame(() => step(i)); };
  step(0);
}
function thumbSvg(sub, cfg) {
  const cat = subCat(sub);
  if (cat === 'bg' || cat === 'frame') return pfpSvg(cfg, { size: 96, shape: ST.shape, anim: false });
  const v = THUMB_VIEW[sub] || 'head';
  return avatarSvg(cfg, Array.isArray(v) ? { box: v, kind: HEAD_SUBS.includes(sub) ? 'h' : UPPER_SUBS.includes(sub) ? 'u' : sub === 'shoes' ? 'l' : '' } : { view: v });
}

/* ---------- layout ---------- */
function studioHtml() {
  return `<section class="studio" id="studio">
    <div class="stage-col">
      <div class="stage card">
        <div class="stage-top">
          <div class="seg" role="tablist" aria-label="Preview">
            <button data-act="view" data-v="full" role="tab"><span class="vlong">Full </span>Body</button><button data-act="view" data-v="pfp" role="tab"><span class="vlong">Profile </span>Picture</button>
          </div>
          <div class="seg small" id="shapeSeg"><button data-act="shape" data-v="circle" title="Circle">${'<i class="dot"></i>'}</button><button data-act="shape" data-v="square" title="Square"><i class="sq"></i></button></div>
          <div class="zoom" id="zoomBox"><button data-act="zoom" data-v="-1" aria-label="Zoom out">${ico('zout')}</button><span id="zoomVal">100%</span><button data-act="zoom" data-v="1" aria-label="Zoom in">${ico('zin')}</button></div>
          <button class="chip" data-act="compare" id="cmpBtn" aria-pressed="false">${ico('compare')}Before / after</button>
        </div>
        <div class="stage-view" id="stageView" tabindex="0" aria-label="Avatar preview. Drag sideways or use the arrow keys to turn it around."></div>
        <div class="stage-note" id="stageNote"></div>
      </div>
      <div class="actions${wizOn() ? ' wiz' : ''}" id="wizActions">${wizOn() ? wizActions() : `
        <button class="btn ghost icon" data-act="undo" id="undoBtn" title="Undo (Ctrl+Z)" aria-label="Undo">${ico('undo')}</button>
        <button class="btn ghost icon" data-act="redo" id="redoBtn" title="Redo (Ctrl+Shift+Z)" aria-label="Redo">${ico('redo')}</button>
        <div class="rand-wrap"><button class="btn" data-act="random">${ico('dice')}<span>Randomize</span></button><button class="btn ghost lockbtn" data-act="locks" aria-expanded="false" title="Lock categories before randomizing">${ico('lock')}<span id="lockCount"></span></button>
          <div class="lockpop card" id="lockPop" hidden><b>Keep these when randomizing</b><div class="lockgrid">${LOCKS.map(([k, n]) => `<label><input type="checkbox" data-lock="${k}"> ${n}</label>`).join('')}</div></div></div>
        <button class="btn ghost" data-act="reset" title="Reset to your saved avatar" aria-label="Reset avatar">${ico('reset')}<span>Reset</span></button>
        <button class="btn pri" data-act="save" id="saveBtn">${ico('save')}<span>Save</span></button>`}
      </div>
    </div>
    <div class="editor card">
      <nav class="cats${wizOn() ? ' wiz' : ''}" id="cats" aria-label="${wizOn() ? 'Steps' : 'Categories'}">${wizOn() ? '' : TABS.map(t => `<button data-act="cat" data-v="${t.id}" title="${t.name}">${ico(t.id === 'expr' ? 'expr' : t.id)}<span>${t.name}</span></button>`).join('')}</nav>
      <div class="subs" id="subs"></div>
      <div class="panel" id="panel"></div>
    </div>
  </section>`;
}
function renderStage() {
  const v = $('#stageView'); if (!v) return;
  const cur = ST.cur, saved = ST.player.cfg || defaultConfig();
  /* fast first: the preview appears at once without the full-figure light, which is added a moment later when clicking pauses */
  const fx = !!ST.fxNow;
  const one = (cfg, back) => ST.view === 'pfp' ? pfpSvg(cfg, { shape: ST.shape, size: 512, anim: ST.player.prefs.anim, fx }) : avatarSvg(cfg, { view: 'full', bg: ST.player.prefs.bodyBg, fx, tall: true, back });
  /* while turning, the background stays still and only the person turns */
  const person = (cfg, back) => avatarSvg(cfg, { view: 'full', fx, tall: true, back }), backdrop = cfg => avatarSvg(cfg, { view: 'full', bg: ST.player.prefs.bodyBg, tall: true, bgOnly: true });
  clearTimeout(ST.fxT); if (!fx) ST.fxT = setTimeout(() => { ST.fxNow = true; renderStage(); ST.fxNow = false; }, 260);
  if (ST.compare) v.innerHTML = `<div class="cmp"><figure><figcaption>Before (saved)</figcaption>${one(saved)}</figure><figure><figcaption>After (now)</figcaption>${one(cur)}</figure></div>`;
  else if (ST.view === 'full' && use3d()) {
    /* real 3D: the canvas stays between edits; only the backdrop and the figure are updated */
    if (!$('#three')) v.innerHTML = `<div class="av-wrap full" style="--z:${ST.zoom}"><div class="photo" id="photo3d"><div class="backdrop"></div><div class="three" id="three"></div></div>
      <button class="spin-btn" data-act="spin" title="Turn all the way around" aria-label="Turn the avatar all the way around">${ico('spin')}<span>360°</span></button><span class="spin-hint">Drag to turn</span></div>`;
    $('#photo3d .backdrop').innerHTML = backdrop(cur); $('#stageView .av-wrap').style.setProperty('--z', ST.zoom);
    /* rebuilt once clicking pauses (the figure shown meanwhile is the last one) */
    clearTimeout(T3.wait); const host = $('#three'), first = !T3.mesh;
    T3.wait = setTimeout(() => update3d(ST.cur, host).catch(e => { console.warn('3d', e); T3.failed = true; renderStage(); }), first ? 0 : 160);
  }
  else if (ST.view === 'full') {
    if (!T3.THREE && !T3.failed && !window.AV_FLAT) load3d().then(() => { if (ST.view === 'full' && !ST.compare) renderStage(); }, () => {});
    /* the back is drawn when the figure is turned (or a moment after edits stop), so picking stays fast */
    const needBack = fx || Math.abs(norm180(ST.ry || 0)) > 60;
    v.innerHTML = `<div class="av-wrap full" style="--z:${ST.zoom}"><div class="photo"><div class="backdrop">${backdrop(cur)}</div><div class="turn${ST.spinning ? ' anim' : ''}" id="turn" style="--ry:${f1(ST.ry || 0)}deg"><div class="side front"><div class="idle">${person(cur)}</div></div><div class="side back"><div class="idle">${needBack ? person(cur, true) : ''}</div></div></div></div>
      <button class="spin-btn" data-act="spin" title="Turn all the way around" aria-label="Turn the avatar all the way around">${ico('spin')}<span>360°</span></button><span class="spin-hint">Drag to turn</span></div>`;
  }
  else v.innerHTML = `<div class="av-wrap ${ST.view}" style="--z:${ST.zoom}">${one(cur)}</div>`;
  $$('[data-act=view]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === ST.view));
  $$('[data-act=shape]').forEach(b => b.classList.toggle('on', b.dataset.v === ST.shape));
  $('#shapeSeg').hidden = ST.view !== 'pfp'; $('#zoomBox').hidden = ST.view !== 'full' || ST.compare;
  $('#zoomVal').textContent = Math.round(ST.zoom * 100) + '%';
  $('#cmpBtn').setAttribute('aria-pressed', ST.compare); $('#cmpBtn').classList.toggle('on', ST.compare);
  $('#undoBtn').disabled = !ST.hist.length; $('#redoBtn').disabled = !ST.fut.length;
  const bad = blockedItems(cur);
  $('#stageNote').innerHTML = bad.length ? `${ico('lock')}<span>Previewing locked items: ${bad.map(b => esc(b.name)).join(', ')}. You can try them on, but they must be unlocked before you save.</span>` : ST.dirty || !ST.player.cfg ? `<span class="dim">${ST.player.cfg ? 'Unsaved changes' : 'Not saved yet: press Save avatar to make this your profile picture'}</span>` : `<span class="dim">${ico('check')} Saved ${new Date(ST.player.savedAt).toLocaleString()}</span>`;
  if ($('#saveBtn')) $('#saveBtn').classList.toggle('pulse', (ST.dirty || !ST.player.cfg) && !bad.length);
  if ($('#lockCount')) $('#lockCount').textContent = ST.player.locks.length ? ST.player.locks.length : '';
}
function renderCats() {
  if (wizOn()) document.getElementById('cats').innerHTML = wizHeader();
  $$('#cats [data-act=cat]').forEach(b => { b.classList.toggle('on', b.dataset.v === ST.cat); b.setAttribute('aria-current', b.dataset.v === ST.cat ? 'true' : 'false'); });
  const t = (wizOn() ? WIZ : TABS).find(x => x.id === ST.cat);
  if (!ST.sub || !t.subs.some(s => s[0] === ST.sub)) ST.sub = t.subs[0][0];
  $('#subs').innerHTML = t.subs.length > 1 ? t.subs.map(([k, n]) => `<button class="sub${k === ST.sub ? ' on' : ''}" data-act="sub" data-v="${k}">${n}${k.startsWith('acc:') && ST.cur.acc[k.slice(4)] ? '<i class="has"></i>' : ''}</button>`).join('') : '';
  $('#subs').hidden = t.subs.length < 2;
}
function swatches(label, list, val, act, extra = '') {
  return `<div class="colrow"><span class="lbl">${label}</span><div class="sw">${list.map(c => `<button class="swc${c === val ? ' on' : ''}" style="--c:${c}" data-act="${act}" data-v="${c}" aria-label="${label} ${c}" aria-pressed="${c === val}"></button>`).join('')}${extra}</div></div>`;
}
function renderPanel(anim, headOnly) {
  const sub = ST.sub, cat = subCat(sub), el = $('#panel'); let h = '';
  PEND = [];
  if (sub === 'eyeColor') h = swatches('Eye colour', PAL.eye, ST.cur.face.eyeColor, 'eyecol') + `<div class="grid">${PAL.eye.map(c => tile('eyeColor:' + c, 'Eye colour', lazyThumb('eyes', Object.assign(JSON.parse(JSON.stringify(ST.cur)), {}, { face: Object.assign({}, ST.cur.face, { eyeColor: c }) })), c === ST.cur.face.eyeColor, '', 'eyecol', c)).join('')}</div>`;
  else if (sub === 'gender') h = genderPanel();
  else if (sub === 'outfit') {
    const groups = [...new Set(OUTFITS.map(o => o.group))];
    if (!groups.includes(ST.group)) ST.group = 'All';
    const list = OUTFITS.filter(o => (ST.group === 'All' || o.group === ST.group) && outfitItems(o).every(([s, it]) => !isDisabled(s, it.id)));
    h = `<p class="dim ohint">A matching top, bottom and shoes in one tap. Change any piece afterwards in Tops, Bottoms or Shoes.</p><div class="groups">${['All', ...groups].map(gn => `<button class="chip${gn === ST.group ? ' on' : ''}" data-act="group" data-v="${esc(gn)}">${esc(gn)}</button>`).join('')}</div>`;
    h += `<div class="grid">${list.map(o => { const locked = outfitItems(o).find(([s, it]) => isLockable(it) && !owns(s, it.id)); const c = applyOutfit(JSON.parse(JSON.stringify(ST.cur)), o);
      return tile('of:' + o.id, o.name, lazyThumb('outfit', c), outfitOn(ST.cur, o), locked ? locked[1].unlock ? locked[1].unlock.label : 'Locked' : '', 'outfit', o.id); }).join('')}</div><p class="count dim">${list.length} outfit${list.length === 1 ? '' : 's'}</p>`;
  }
  else if (sub === 'freckles') h = `<div class="grid">${['None', 'Light', 'Medium', 'Lots'].map((n, i) => { const c = JSON.parse(JSON.stringify(ST.cur)); c.face.freckles = i; return tile('fr' + i, n, lazyThumb('freckles', c), ST.cur.face.freckles === i, '', 'freckles', i); }).join('')}</div>`;
  else {
    const sel = curSel(sub), items = AV.items[cat].filter(it => (cat !== 'acc' || it.slot === sub.slice(4)) && !isDisabled(cat, it.id));
    const groups = [...new Set(items.map(i => i.group).filter(Boolean))];
    if (!groups.includes(ST.group)) ST.group = 'All';
    const selIt = sel && sel.id ? assetOf(cat, sel.id) : null;
    /* fine tuning rows for the face (closed lists, saved by name) */
    const sizeRow = (k, label) => `<div class="colrow"><span class="lbl">${label}</span><div class="pats">${FACE_SIZES[k].map(([v, n]) => `<button class="chip${(ST.cur.face[k] || FACE_DEF[k]) === v ? ' on' : ''}" data-act="fsize" data-v="${k}:${v}">${n}</button>`).join('')}</div></div>`;
    if (sub === 'eyes') h += sizeRow('eyeSize', 'Size') + sizeRow('eyeSpace', 'Spacing') + sizeRow('eyeTilt', 'Tilt');
    if (sub === 'nose') h += sizeRow('noseSize', 'Size');
    if (sub === 'mouth') h += sizeRow('mouthSize', 'Width');
    const hairCol = (k, label) => swatches(label, PAL.hair, ST.cur.face[k], 'facecol', `<button class="chip${ST.cur.face[k] ? '' : ' on'}" data-act="facecol" data-v="${k}:">Match hair</button>`).replace(/data-act="facecol" data-v="(#[0-9a-f]+)"/g, `data-act="facecol" data-v="${k}:$1"`);
    if (sub === 'brows') h += hairCol('browColor', 'Brow colour');
    if (sub === 'beard' && ST.cur.face.beard && ST.cur.face.beard !== 'none') h += hairCol('beardColor', 'Colour');
    /* colour rows for the selected item */
    if (selIt && selIt.colors.length) {
      const pal = palOf(selIt);
      if (cat === 'hair') {
        const nat = PAL.hair.slice(0, PAL.hairNatural), cre = PAL.hair.slice(PAL.hairNatural);
        h += swatches(selIt.colors[0] + ' · natural', nat, sel.c1, 'col1') + swatches(selIt.colors[0] + ' · creative', cre, sel.c1, 'col1');
        if (selIt.colors[1]) h += swatches(selIt.colors[1], PAL.hair, sel.c2, 'col2');
      } else {
        h += swatches(selIt.colors[0], pal, sel.c1, 'col1');
        if (selIt.colors[1]) h += swatches(selIt.colors[1], pal, sel.c2, 'col2');
      }
      if ((cat === 'top' || cat === 'bottom') && selIt.pats && selIt.pats.length) h += `<div class="colrow"><span class="lbl">Pattern</span><div class="pats">${selIt.pats.filter(p => PATTERNS[p] && !ST.admin.disabled.includes('pattern:' + p)).map(p => `<button class="chip${(sel.pat || 'solid') === p ? ' on' : ''}" data-act="pat" data-v="${p}">${esc(PATTERNS[p].name)}</button>`).join('')}</div></div>`;
      if (cat === 'frame' && selIt.animated) h += `<div class="colrow"><span class="lbl">Motion</span><div class="pats"><button class="chip${sel.anim !== false ? ' on' : ''}" data-act="fanim" data-v="1">Animated</button><button class="chip${sel.anim === false ? ' on' : ''}" data-act="fanim" data-v="0">Still</button></div></div>`;
    }
    if (groups.length > 1) h += `<div class="groups">${['All', ...groups].map(gn => `<button class="chip${gn === ST.group ? ' on' : ''}" data-act="group" data-v="${esc(gn)}">${esc(gn)}</button>`).join('')}</div>`;
    /* a pick in the same list changes no thumbnail: only the colour rows and the highlight */
    if (headOnly && $('#panel .phead')) {
      $('#panel .phead').innerHTML = h;
      $$('#panel .tile[data-act=pick]').forEach(t => { const on = (t.dataset.v || '') === ((sel && sel.id) || ''); t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); });
      return;
    }
    h = `<div class="phead">${h}</div>`;
    const shownItems = items.filter(it => ST.group === 'All' || it.group === ST.group);
    let tiles = '';
    if (cat === 'hat' || cat === 'acc') { const c = applyPick(JSON.parse(JSON.stringify(ST.cur)), sub, null); tiles += tile('none', 'None', lazyThumb(sub, c), !sel || !sel.id, '', 'pick', ''); }
    for (const it of shownItems) {
      const c = applyPick(JSON.parse(JSON.stringify(ST.cur)), sub, it.id), locked = isLockable(it) && !owns(cat, it.id);
      if (cat === 'hair') c.hat = { id: null, c1: null, c2: null };
      if (['eyes', 'brows'].includes(cat)) c.acc.eyes = null;
      const why = locked ? (it.season ? (COLL_BY[it.season] || {}).name + (ST.admin.collections[it.season] ? ' event' : ' (event not active)') : '') + (it.unlock ? (it.season ? ' · ' : '') + it.unlock.label : '') : '';
      tiles += tile(it.id, it.name, lazyThumb(cat === 'skin' ? 'skin' : sub, c), sel && sel.id === it.id, locked ? why : '', 'pick', it.id, it.season);
    }
    h += `<div class="grid${cat === 'bg' || cat === 'frame' ? ' round' : ''}">${tiles}</div>`;
    h += `<p class="count dim">${shownItems.length} option${shownItems.length === 1 ? '' : 's'}${groups.length > 1 && ST.group !== 'All' ? ' in ' + esc(ST.group) : ''}</p>`;
  }
  el.innerHTML = h; fillThumbs(); if (anim) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
}
function tile(key, name, svg, on, lock, act, v, season) {
  return `<button class="tile${on ? ' on' : ''}${lock ? ' locked' : ''}" data-act="${act}" data-v="${esc(String(v))}" aria-pressed="${on}" title="${esc(name + (lock ? ' · Locked: ' + lock : ''))}">
    <span class="th">${svg}</span><span class="nm">${esc(name)}</span>${lock ? `<span class="lk">${ico('lock')}</span>` : ''}${season ? `<span class="ssn">${esc((COLL_BY[season] || {}).name || '')}</span>` : ''}</button>`;
}
let refreshT = 0;
function studioRefresh(why) {
  renderStage();
  /* the option tiles show the avatar with each option, so they follow every change (batched to one frame); a pick only moves the highlight */
  cancelAnimationFrame(refreshT); refreshT = requestAnimationFrame(() => { renderCats(); renderPanel(false, why === 'pick'); if (typeof previewRefresh === 'function') previewRefresh(); });
}
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = msg; $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2800); setTimeout(() => t.remove(), 3300);
}
async function studioAct(act, v, el) {
  switch (act) {
    case 'view': ST.view = v; ST.compare = false; renderStage(); break;
    case 'shape': ST.shape = v; renderStage(); if (ST.cat === 'bg' || ST.cat === 'frame') renderPanel(); break;
    case 'zoom': ST.zoom = clamp(Math.round((ST.zoom + (+v) * .25) * 100) / 100, 1, 2.5); renderStage(); break;
    case 'compare': ST.compare = !ST.compare; renderStage(); break;
    case 'spin': spinOnce(); break;
    case 'cat': ST.cat = v; ST.sub = null; ST.group = 'All'; renderCats(); renderPanel(true); if (['bg', 'frame'].includes(v) && ST.view !== 'pfp') { ST.view = 'pfp'; renderStage(); } break;
    case 'sub': ST.sub = v; ST.group = 'All'; renderCats(); renderPanel(true); break;
    case 'group': ST.group = v; renderPanel(); break;
    case 'gender': ST.gender = v; edit(c => applyGender(c, v), 'starting look'); document.getElementById('wizActions').innerHTML = wizActions(); renderCats(); break;
    case 'wnext': if (ST.wiz === WIZ.length - 1) wizFinish(); else if (ST.wiz > 0 || ST.gender) wizGo(ST.wiz + 1); break;
    case 'wback': wizGo(ST.wiz - 1); break;
    case 'wgo': if (+v <= ST.wiz) wizGo(+v); break;
    case 'wrandom': if (ST.wiz === 0) studioAct('gender', Math.random() < .5 ? 'boy' : 'girl'); else wizRandom(); break;
    case 'outfit': { const o = outfitOf(v); if (!o) return;
      edit(c => applyOutfit(c, o), 'outfit');
      const locked = outfitItems(o).find(([s, it]) => isLockable(it) && !owns(s, it.id));
      if (locked) toast(`${ico('eye')} Previewing <b>${esc(o.name)}</b>: ${esc(locked[1].unlock ? locked[1].unlock.label : 'locked')}`, 'info');
      break; }
    case 'pick': { const sub = ST.sub, cat = subCat(sub), it = v ? assetOf(cat, v) : null;
      if (it && isDisabled(cat, it.id)) return toast('That item is unavailable.', 'warn');
      edit(c => applyPick(c, sub, v || null), 'pick');
      if (it && isLockable(it) && !owns(cat, it.id)) toast(`${ico('eye')} Previewing <b>${esc(it.name)}</b>: locked until earned`, 'info');
      break; }
    case 'col1': case 'col2': { const k = act === 'col1' ? 'c1' : 'c2', sub = ST.sub; edit(c => { const s = sub.startsWith('acc:') ? c.acc[sub.slice(4)] : c[sub]; if (s) s[k] = v; }, 'colour'); break; }
    case 'pat': edit(c => { c[ST.sub].pat = v === 'solid' ? '' : v; }, 'pattern'); break;
    case 'fanim': edit(c => { c.frame.anim = v === '1'; }, 'motion'); break;
    case 'eyecol': edit(c => { c.face.eyeColor = v; }, 'eye colour'); break;
    case 'fsize': { const [k, val] = v.split(':'); edit(c => { c.face[k] = val; }, 'size'); break; }
    case 'facecol': { const [k, val] = v.split(':'); edit(c => { c.face[k] = val || null; }, 'colour'); break; }
    case 'freckles': edit(c => { c.face.freckles = +v; }, 'freckles'); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'random': edit(c => Object.assign(c, randomConfig(c, ST.player.locks, policy())), 'random'); break;
    case 'locks': { const p = $('#lockPop'); p.hidden = !p.hidden; el.setAttribute('aria-expanded', !p.hidden); $$('[data-lock]', p).forEach(i => { i.checked = ST.player.locks.includes(i.dataset.lock); }); break; }
    case 'reset': edit(c => Object.assign(c, ST.player.cfg ? JSON.parse(JSON.stringify(ST.player.cfg)) : defaultConfig()), 'reset'); toast(ST.player.cfg ? 'Back to your saved avatar (Undo brings your changes back)' : 'Back to the starting avatar'); break;
    case 'save': { const b = $('#saveBtn'); b.disabled = true; const r = await saveAvatar(); b.disabled = false; if (r.ok) { toast(`${ico('check')} Avatar saved. Your profile picture is updated everywhere.`, 'ok'); studioRefresh('save'); if (AV_SITE) { sitePost({ pbx: 'avatar-saved' }); sitePost({ pbx: 'save' }); } } else toast(esc(r.msg), 'warn'); break; }
  }
}
const norm180 = a => ((a % 360) + 540) % 360 - 180;
function setTurn(deg) { ST.ry = deg; const t = $('#turn'); if (t) t.style.setProperty('--ry', f1(deg) + 'deg'); }
function ensureBack() { const b = $('#turn .side.back .idle'); if (b && !b.firstChild) b.innerHTML = avatarSvg(ST.cur, { view: 'full', tall: true, back: true }); }
/* one full turn, then back to the front */
function spinOnce() {
  if ($('#three') && !ST.spinning) { const a0 = Math.round((ST.ry || 0) / 360) * 360, t0 = performance.now(); ST.spinning = true; const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const step = now => { const k = Math.min(1, (now - t0) / 1600); ST.ry = a0 + 360 * ease(k); if (k < 1) requestAnimationFrame(step); else { ST.ry = 0; ST.spinning = false; } }; requestAnimationFrame(step); return; }
  const t = $('#turn'); if (!t || ST.spinning) return; ensureBack();
  const start = Math.round((ST.ry || 0) / 360) * 360; setTurn(start); ST.spinning = true; t.classList.add('anim');
  requestAnimationFrame(() => requestAnimationFrame(() => setTurn(start + 360)));
  setTimeout(() => { ST.spinning = false; t.classList.remove('anim'); setTurn(0); }, 1700);
}
/* drag sideways on the figure to turn it (vertical drags still scroll the page) */
function turnDrag(view) {
  let x0 = null, a0 = 0, id = null;
  view.addEventListener('pointerdown', e => { if (!(e.target.closest('#turn') || e.target.closest('#three')) || ST.spinning) return; x0 = e.clientX; a0 = ST.ry || 0; id = e.pointerId; ensureBack(); view.classList.add('dragging'); });
  view.addEventListener('pointermove', e => { if (x0 == null || e.pointerId !== id) return; if (Math.abs(e.clientX - x0) > 4) { try { view.setPointerCapture(id); } catch (err) { /* already released */ } } setTurn(a0 + (e.clientX - x0) * .8); });
  const end = () => { if (x0 == null) return; x0 = null; view.classList.remove('dragging'); setTurn(norm180(ST.ry || 0)); };
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
  view.addEventListener('keydown', e => { if (!$('#turn') && !$('#three')) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { ensureBack(); setTurn(norm180((ST.ry || 0) + (e.key === 'ArrowLeft' ? -30 : 30))); e.preventDefault(); } });
}
function startStudioUi(root) {
  root.innerHTML = studioHtml();
  turnDrag($('#stageView'));
  root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || !root.contains(b)) return; studioAct(b.dataset.act, b.dataset.v, b); });
  root.addEventListener('change', e => { const i = e.target.closest('[data-lock]'); if (!i) return; const k = i.dataset.lock, L_ = ST.player.locks; if (i.checked && !L_.includes(k)) L_.push(k); if (!i.checked) ST.player.locks = L_.filter(x => x !== k); savePlayer(); renderStage(); });
  document.addEventListener('click', e => { const p = $('#lockPop'); if (p && !p.hidden && !e.target.closest('.rand-wrap')) { p.hidden = true; } });
  document.addEventListener('keydown', e => {
    if (!$('#studio') || $('#studio').closest('[hidden]') || e.target.closest('input,textarea,select')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
  });
  renderCats(); renderPanel(); renderStage();
}
