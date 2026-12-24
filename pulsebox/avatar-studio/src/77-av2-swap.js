/* ==========================================================================
   The new hand-drawn style takes over the drawing (test site only).
   The new-style parts (v2/av2*.js) are joined into the page before these
   files by the build. The creator keeps its catalogue, saving, wizard and
   rules; only the face options change to the new style's own set, and
   avatarSvg / pfpSvg now draw with the new style. Item ids are the same, so
   saved avatars carry over.
   ========================================================================== */
const AV2 = window.AV2;
/* face options: the new style's own (the old ones had no match in the new drawing) */
function av2Items(cat, list) { AV.items[cat] = []; AV.by[cat] = {}; list.forEach(([id, name]) => addAsset(cat, { id, name })); }
av2Items('eyes', Object.entries(AV2.EYES));
av2Items('brows', Object.entries(AV2.BROWS));
av2Items('shape', Object.entries(AV2.SHAPES));
av2Items('mouth', [['smile', 'Smile'], ['smirk', 'Smirk with teeth'], ['smirk-sparkle', 'Smirk with a tooth sparkle'], ['grin', 'Big grin'], ['grin-sparkle', 'Big grin with a sparkle'], ['neutral', 'Calm'], ['pout', 'Pout']]);
/* the creator has a Sturdy build between Athletic and Broad */
AV2.BUILDS.sturdy = { name: 'Sturdy', sh: 69, wa: 50, aw: 32, hip: 50 };
/* accessories that only the new style has: your blacked-out shades, the silver chain and the three watches */
for (const [id, like] of [['shades-black', 'sun-round'], ['shades-agent', 'sun-round'], ['silver-chain', 'chain'], ['watch-iced', 'watch'], ['watch-gold', 'watch'], ['watch-black', 'smart-watch']]) {
  const b = assetOf('acc', like), n = AV2.ACC[id];
  if (b && n && !assetOf('acc', id)) addAsset('acc', Object.assign({}, b, { id, name: n.name, def: { c1: n.c1, c2: n.c2 }, colors: /^watch-|shades-agent/.test(id) ? [] : b.colors, unlock: id === 'shades-agent' ? assetOf('top', 'suit-black').unlock : undefined, season: undefined }));
}
const AV2_GIRL_HAIR = /long|bob|lob|pony|bun|braid|pigtail|puff|ringlet|curly-(medium|long|bangs|ombre)|half|wolf|shoulder|locs-updo|bantu|pixie/;
const AV2_POSE = { hip: 'pocket', hips: 'hips', wave: 'wave', lean: 'pockets', crossed: 'relaxed', relaxed: 'relaxed', pocket: 'pocket', pockets: 'pockets', tie: 'tie', watch: 'watch' };
/* a creator config in the new style's shape */
function toAv2(c) {
  const f = c.face || {}, m = f.mouth || 'smile', sk = assetOf('skin', c.skin), body = c.body || {};
  const sel = s => s && s.id ? { id: s.id, c1: s.c1 || undefined, c2: s.c2 || undefined } : null;
  const acc = {}; for (const [slot] of ACC_SLOTS) { const a = c.acc && c.acc[slot]; if (a && a.id && AV2.ACC[a.id]) acc[slot] = { id: a.id, c1: a.c1 || undefined, c2: a.c2 || undefined, side: a.side || 'R' }; }
  const girl = c.gender ? c.gender === 'girl' : AV2_GIRL_HAIR.test((c.hair && c.hair.id) || '');
  return { gender: girl ? 'girl' : 'boy', skin: sk ? sk.color : '#e3a97c', build: AV2.BUILDS[body.build] ? body.build : 'average', height: AV2.HEIGHTS[body.height] ? body.height : 'average', pose: 'relaxed',
    face: { shape: AV2.SHAPES[f.shape] ? f.shape : 'oval', eyes: AV2.EYES[f.eyes] ? f.eyes : 'almond', eyeColor: f.eyeColor || '#6b4a2e', brows: AV2.BROWS[f.brows] ? f.brows : 'straight', browColor: f.browColor || undefined,
      mouth: m.replace('-sparkle', ''), sparkle: /sparkle/.test(m), freckles: +f.freckles || 0,
      eyeScale: { small: .9, large: 1.14 }[f.eyeSize] || 1, eyeDX: { close: 16, wide: 20.5 }[f.eyeSpace] || 18, eyeTilt: { down: -7, up: 7 }[f.eyeTilt] || 0, mouthScale: { narrow: .86, wide: 1.16 }[f.mouthSize] || 1, beard: f.beard || 'none', beardColor: f.beardColor || undefined, detail: f.detail || 'none' },
    hair: sel(c.hair) || { id: 'short-crop' }, top: sel(c.top) || { id: 'tee' }, bottom: sel(c.bottom) || { id: 'jeans' }, shoes: sel(c.shoes) || { id: 'sneakers' },
    hat: c.hat && c.hat.id ? sel(c.hat) : { id: 'none' }, acc, watch: { id: 'none' }, neck: 'none' };
}
/* a creator background, drawn into a w x h box (with its gradients) */
function av2Bg(cfg, w, h) {
  const b = cfg.bg && cfg.bg.id && assetOf('bg', cfg.bg.id); if (!b) return '';
  try { volStart(); const s = b.draw({ uid: 'b' + (++RUID).toString(36) + '_', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, item: b }, 0, 0, w, h); return `<defs>${volDefs()}</defs>` + s; } catch (e) { console.error(e); return ''; }
}
avatarSvg = function (cfg, o = {}) {
  const v = toAv2(cfg); if (o.pose) v.pose = AV2_POSE[o.pose] || 'relaxed';
  const cls = o.cls ? ` class="${o.cls}"` : '';
  if (o.bgOnly) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 590"${cls} role="img" aria-label="Background">${av2Bg(cfg, 300, 590)}</svg>`;
  let s = AV2.av2Svg(v, { view: o.view && o.view !== 'full' ? o.view : undefined });
  if (o.bg && (!o.view || o.view === 'full')) s = s.replace(/(<svg[^>]*>)/, `$1${av2Bg(cfg, 300, 590)}`);
  return cls ? s.replace('<svg ', `<svg${cls} `) : s;
};
/* what the profile picture shows, in the body's own units (300 x 590): x, y and the square's size. Head, shoulders and chest, with room for tall hats */
let PFP_CROP = [5, 10, 290];
pfpSvg = function (cfg, o = {}) {
  const S = o.size || 256, shape = o.shape || 'circle', uid = 'p' + (++RUID).toString(36) + '_';
  const inner = AV2.av2Svg(toAv2(cfg), { view: 'pfp' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const fr = cfg.frame && cfg.frame.id ? assetOf('frame', cfg.frame.id) : null;
  let frame = '';
  volStart();
  if (fr) try { frame = fr.draw({ uid: uid + 'fr', c1: cfg.frame.c1 || fr.def.c1, c2: cfg.frame.c2 || fr.def.c2, anim: o.anim !== false && cfg.frame.anim !== false, item: fr }, shape, S); } catch (e) { console.error(e); }
  const fdefs = volDefs(), bg = av2Bg(cfg, S, S) || `<rect width="${S}" height="${S}" fill="#1d2231"/>`;
  const clip = shape === 'circle' ? `<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}"/>` : `<rect width="${S}" height="${S}" rx="${S * .14}"/>`, [cx, cy, cw] = o.crop || PFP_CROP, k = S / cw;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"${o.cls ? ` class="${o.cls}"` : ''} role="img" aria-label="Profile picture"><defs>${fdefs}<clipPath id="${uid}clip">${clip}</clipPath></defs>` +
    `<g clip-path="url(#${uid}clip)">${bg}<g transform="scale(${f1(k * 1000) / 1000}) translate(${-cx} ${-cy})">${inner}</g></g>${frame}</svg>`;
};
