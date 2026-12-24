/* ==========================================================================
   Rendering: a config becomes layered SVG. Assets return named layers:

     hair    { back, front }            back: behind the head and body; front: bangs over the forehead
                                        item.top = highest y of the hair (default 72), item.wide = half width (default 98)
                                        item.hatClip = false to never clip under a hat (bald, buzz cuts)
     hat     { back, front }            item.cut = y of the brim line; hair above it is hidden under the hat
                                        (no cut: headbands, headphones, crowns sit on top of the hair)
     top     { back, body }             back: a hood behind the head; body: the garment over the torso and arms
     bottom  { body }    shoes { body }
     acc     { back, body, face, front, float }
                                        back: behind the body (backpacks); body: over clothes (necklaces, watches);
                                        face: on the face (stickers, earrings); front: over hair (glasses);
                                        float: in front of everything (pets, floating stars)
     bg      draw(ctx, x, y, w, h) -> svg filling that box
     frame   draw(ctx, shape, S) -> svg overlay on an S x S picture; shape 'circle' | 'square'

   ctx (given to every draw): uid (prefix for ids), cfg, skin, face, c1, c2 (the item's colours),
   fill (c1 or a pattern paint), def(str) (adds to <defs>), hair / hat / top (the items worn),
   hairTop, hairWide (for hats), cut (hat brim, for hair), G (body landmarks)
   ========================================================================== */
let RUID = 0;

function mkCtx(cfg, uid) {
  const hair = cfg.hair && assetOf('hair', cfg.hair.id), hat = cfg.hat && cfg.hat.id ? assetOf('hat', cfg.hat.id) : null, top = cfg.top && assetOf('top', cfg.top.id);
  const skin = (assetOf('skin', cfg.skin) || AV.items.skin[8]).color, defs = [];
  const hc = cfg.hair && cfg.hair.c1 || '#3f2b20', f = cfg.face, ht = headT(cfg);
  return {
    uid, cfg, skin, face: f, hair, hat, top, G, defs, def: s => defs.push(s),
    browCol: f.browColor ? f.browColor : hair && hair.bald ? shade(hc, -.15) : shade(hc, isDark(hc) ? .05 : -.25),
    beardCol: f.beardColor || shade(hc, isDark(hc) ? .04 : -.12),
    eyeK: fsv('eyeSize', f.eyeSize), eyeDX: fsv('eyeSpace', f.eyeSpace), eyeTilt: fsv('eyeTilt', f.eyeTilt),
    /* the neck is drawn with the head and reaches down under the collar whatever the head scale */
    neckBot: 300 + (304 - 300 - ht.dy) / ht.k, neckK: bodyT(cfg).nk,
    hairTop: hair ? (hair.top ?? 72) : 86, hairWide: hair ? (hair.wide ?? 98) : 88, cut: hat && hat.cut != null ? hat.cut : (typeof window !== 'undefined' && window.AV_TEST_CUT) || null,
  };
}
/* draw one item with its colours put into ctx */
function drawItem(ctx, cat, sel, extra) {
  const it = sel && sel.id ? assetOf(cat, sel.id) : null; if (!it || !it.draw) return {};
  const c = Object.assign({}, ctx, { item: it, c1: sel.c1 || it.def.c1 || '#888888', c2: sel.c2 || it.def.c2 || it.def.c1 || '#555555', pat: sel.pat || '' }, extra || {});
  c.fill = c.c1;
  if (c.pat && PATTERNS[c.pat] && c.pat !== 'solid') { const pid = ctx.uid + cat + 'p'; ctx.def(PATTERNS[c.pat].def(pid, c.c1, c.c2)); c.fill = `url(#${pid})`; }
  try { const r = it.draw(c); return typeof r === 'string' ? { body: r } : r || {}; }
  catch (e) { console.error('asset', cat, it.id, e); return {}; }
}
/* the whole avatar in 400 x 600 coordinates (no <svg> wrapper) */
const BALD = ['bald', 'bald-shine'], SHORT_BACK = ['buzz-cut', 'skin-fade', 'line-buzz'];
function avatarInner(cfg, uid, back) {
  const ctx = mkCtx(cfg, uid), A = cfg.acc || {};
  const hair = drawItem(ctx, 'hair', cfg.hair), hat = drawItem(ctx, 'hat', cfg.hat), top = drawItem(ctx, 'top', cfg.top);
  const bot = drawItem(ctx, 'bottom', cfg.bottom), shoes = drawItem(ctx, 'shoes', cfg.shoes);
  /* accessories on the head (eyewear, face, ears, floating) scale with the head; the rest with the body; pets stand apart */
  const HEAD_SLOTS = ['eyes', 'face', 'ear', 'float'], slots = Object.keys(A).filter(k => A[k] && A[k].id);
  const acc = slots.filter(k => !HEAD_SLOTS.includes(k) && k !== 'pet').map(k => drawItem(ctx, 'acc', A[k]));
  const accH = slots.filter(k => HEAD_SLOTS.includes(k)).map(k => drawItem(ctx, 'acc', A[k]));
  const pets = slots.filter(k => k === 'pet').map(k => drawItem(ctx, 'acc', A[k]));
  const L_ = (k, list) => list.map(x => x[k] || '').join('');
  const bt = bodyT(cfg), H = s => s ? `<g transform="${headT(cfg).t}">${s}</g>` : '', tr = k => s => s ? `<g transform="${bt[k]}">${s}</g>` : '';
  const B = s => tr('U')(fitBands(s, uid, ctx)), LO = tr('L'), FT = tr('F'), PT = tr('P');
  /* hair under a hat: hidden above the brim line (bald and buzz styles are never clipped) */
  let hb = hair.back || '', hf = hair.front || '';
  if (ctx.cut != null && ctx.hair && ctx.hair.hatClip !== false) {
    ctx.def(`<clipPath id="${uid}hat"><rect x="-50" y="${ctx.cut}" width="500" height="700"/></clipPath>`);
    hb = g(hb, `clip-path="url(#${uid}hat)"`); hf = g(hf, `clip-path="url(#${uid}hat)"`);
  }
  const x = assetOf('expr', cfg.face.expr);
  const sh = `<ellipse cx="200" cy="${f1(bt.ankle + 25)}" rx="${f1(58 * bt.lx)}" ry="9" fill="#05060a" opacity=".32"/>`;
  if (back) {
    /* seen from behind: the head is the back of the hair (bald heads stay skin), the hood and backpack sit on top */
    const hid = cfg.hair && cfg.hair.id, hcol = (cfg.hair && cfg.hair.c1) || '#3a2a20', cap = BALD.includes(hid) ? '' :
      `<clipPath id="${uid}bk"><rect x="0" y="0" width="400" height="${SHORT_BACK.includes(hid) ? 250 : 268}"/></clipPath>` + g(P(headPath(cfg.face.shape), hcol, { w: 0 }) + spot(200, 150, 60, 50, '#ffffff', .12), `clip-path="url(#${uid}bk)"`);
    const bodyB = [
      sh, LO(legsSkinSvg(ctx) + (bot.body || '')), FT(shoes.body || ''), B(upperSkinSvg(ctx)),
      H(neckSvg(ctx)), B((top.body || '') + handsSvg(ctx)),
      H(earSvg(cfg.face.ears, ctx.skin, -1) + earSvg(cfg.face.ears, ctx.skin, 1) + headSvg(ctx) + hb + hf + cap + (top.back || '') + (hat.back || '') + (hat.front || '')),
      B(L_('body', acc) + L_('back', acc)), PT(L_('float', pets) + L_('body', pets)),
    ].join('');
    return { defs: ctx.defs.join(''), body: `<g transform="translate(400 0) scale(-1 1)">${bodyB}</g>` };
  }
  const body = [
    sh,
    B(L_('back', acc)), H((hat.back || '') + L_('back', accH) + hb + (top.back || '')),
    LO(legsSkinSvg(ctx) + (bot.body || '')), FT(shoes.body || ''), B(upperSkinSvg(ctx)),
    H(neckSvg(ctx)), B((top.body || '') + L_('body', acc) + handsSvg(ctx) + (RPOSE && RPOSE.crossed ? crossedArmsSvg(ctx, cfg) : '')),
    H(spot(200, chinOf(cfg.face.shape) + 22, 56, 15, '#0a0612', .3) + earSvg(cfg.face.ears, ctx.skin, -1) + earSvg(cfg.face.ears, ctx.skin, 1) + headSvg(ctx) + beardSvg(ctx) + faceSvg(ctx) + L_('face', accH) + L_('body', accH) +
      hf + L_('front', accH) + (hat.front || '') + L_('float', accH) + (x && x.extra ? exprExtra(x.extra) : '')),
    PT(L_('float', pets) + L_('body', pets)),
  ].join('');
  /* a pose may tilt the body from the feet and the head from the neck */
  let out = body;
  if (RPOSE && RPOSE.head) out = out.replace(/<g transform="(translate\(200 [^"]*scale\([^"]*translate\(-200 -300\))">/g, (m, t) => `<g transform="rotate(${RPOSE.head} 200 ${f1(296 + headT(cfg).dy)}) ${t}">`);
  if (RPOSE && RPOSE.tilt) out = `<g transform="rotate(${RPOSE.tilt} 200 ${f1(bt.ankle + 20)})">${out}</g>`;
  return { defs: ctx.defs.join(''), body: out };
}
/* named crops: 'h' boxes are in head coordinates, 'b' in body coordinates; both follow each avatar's proportions */
const VIEWS = { full: [null, 'full'], head: [[66, 40, 268, 268], 'h'], face: [[122, 132, 156, 156], 'h'], torso: [[70, 230, 260, 260], 'u'], legs: [[100, 420, 200, 200], 'l'] };
function pfpBox(cfg) { const [x, y, w] = mapBox(G.pfp, 'h', cfg), s = w * 1.2; return [200 - s / 2, y + w * .02, s, s]; }
/* the whole figure, hat to shoes, in a 2:3 box (taller builds get a slightly larger box, never cropped) */
function fullBox(cfg) {
  const top = mapBox([0, 18, 1, 1], 'h', cfg)[1], bottom = bodyT(cfg).ankle + 36, h = Math.max(600, bottom - top), w = h * 2 / 3;
  return [200 - w / 2, bottom - h, w, h];
}
function viewBox(cfg, o) {
  if (o.tall) { const [x, y, w, h] = fullBox(cfg), nw = cfg.acc && cfg.acc.pet && cfg.acc.pet.id ? w : h * 9 / 16; return [200 - nw / 2, y, nw, h]; }
  if (o.box) return o.kind ? mapBox(o.box, o.kind, cfg) : o.hbox ? mapBox(o.box, 'h', cfg) : o.box;
  if ((o.view || 'full') === 'full') return fullBox(cfg);
  if (o.view === 'pfp') return pfpBox(cfg);
  const [b, k] = VIEWS[o.view || 'full'] || VIEWS.full; return mapBox(b, k, cfg);
}
function avatarSvg(cfg, o = {}) {
  volStart();
  RPOSE = o.pose ? POSES[o.pose] || null : null; RFIT = o.fit || 0;
  const uid = 'a' + (++RUID).toString(36) + '_', v = viewBox(cfg, o).map(f1), { defs, body } = o.bgOnly ? { defs: '', body: '' } : avatarInner(cfg, uid, o.back);
  RPOSE = null; RFIT = 0;
  let bg = '';
  if (o.bg && cfg.bg && cfg.bg.id) { const b = assetOf('bg', cfg.bg.id); if (b) { const c = { uid: uid + 'bg', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, def: s => s, item: b }; try { bg = b.draw(c, v[0], v[1], v[2], v[3]); } catch (e) { console.error(e); } } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}"${o.cls ? ` class="${o.cls}"` : ''} role="img" aria-label="Avatar"><defs>${defs}${volDefs()}</defs>${bg}${o.fx ? lightFx(uid, body, v) : body}</svg>`;
}
/* the profile picture: background, head and shoulders, frame; S x S, circle or square */
function pfpSvg(cfg, o = {}) {
  volStart();
  const S = o.size || 256, shape = o.shape || 'circle', uid = 'p' + (++RUID).toString(36) + '_', [vx, vy, vw] = pfpBox(cfg), k = S / vw;
  const { defs, body } = avatarInner(cfg, uid);
  const b = cfg.bg && cfg.bg.id ? assetOf('bg', cfg.bg.id) : null, fr = cfg.frame && cfg.frame.id ? assetOf('frame', cfg.frame.id) : null;
  let bg = `<rect width="${S}" height="${S}" fill="#1d2231"/>`;
  if (b) try { bg = b.draw({ uid: uid + 'bg', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, item: b }, 0, 0, S, S); } catch (e) { console.error(e); }
  let frame = '';
  if (fr) try { frame = fr.draw({ uid: uid + 'fr', c1: cfg.frame.c1 || fr.def.c1, c2: cfg.frame.c2 || fr.def.c2, anim: o.anim !== false && cfg.frame.anim !== false, item: fr }, shape, S); } catch (e) { console.error(e); }
  const clip = shape === 'circle' ? `<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}"/>` : `<rect width="${S}" height="${S}" rx="${S * .14}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"${o.cls ? ` class="${o.cls}"` : ''} role="img" aria-label="Profile picture"><defs>${defs}${volDefs()}<clipPath id="${uid}clip">${clip}</clipPath></defs>` +
    `<g clip-path="url(#${uid}clip)">${bg}<g transform="scale(${k}) translate(${-vx} ${-vy})">${S >= 160 && o.fx !== false ? lightFx(uid, body, [vx, vy, vw, vw]) : body}</g></g>${frame}</svg>`;
}
/* soft studio light over the whole figure: light from the top left, shade toward the bottom right, a cool rim on the
   right edge; masked to the figure's own silhouette, so it unifies skin, hair and clothes like one lit object */
function lightFx(uid, body, box) {
  const [x, y, w, h] = box;
  return `<g id="${uid}fig">${body}</g><mask id="${uid}fm" mask-type="alpha" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><use href="#${uid}fig"/></mask>` +
    `<linearGradient id="${uid}fl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6e8" stop-opacity=".28"/><stop offset=".45" stop-color="#fff6e8" stop-opacity="0"/><stop offset=".62" stop-color="#140a26" stop-opacity="0"/><stop offset="1" stop-color="#140a26" stop-opacity=".4"/></linearGradient>` +
    `<linearGradient id="${uid}fr" x1="0" y1="0" x2="1" y2="0"><stop offset=".78" stop-color="#9fd8ff" stop-opacity="0"/><stop offset="1" stop-color="#9fd8ff" stop-opacity=".22"/></linearGradient>` +
    `<g mask="url(#${uid}fm)" pointer-events="none"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${uid}fl)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${uid}fr)"/></g>`;
}
/* rasterise an SVG string to a PNG data URL (for the stored profile picture) */
/* the small round picture the site shows (account button, account box): drawn at 216 px so it stays sharp at 72 px on 3x phone
   screens, on the site's dark colour, as WebP (JPEG where the browser can't make WebP) so it stays small in the account's saves */
function svgToIcon(svg, px) {
  return new Promise((res, rej) => {
    const img = new Image(), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/class="av-anim[^"]*"/g, '').replace('<svg ', `<svg width="${px}" height="${px}" `));
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1b1f2c'; x.fillRect(0, 0, px, px); x.drawImage(img, 0, 0, px, px);
      const w = c.toDataURL('image/webp', .9); res(w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', .9)); } catch (e) { rej(e); } };
    img.onerror = () => rej(new Error('render failed')); img.src = url;
  });
}
const ICON_V = 4;   /* bump when the site picture changes, so saved avatars redraw theirs */
function svgToPng(svg, px) {
  return new Promise((res, rej) => {
    const img = new Image(), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/class="av-anim[^"]*"/g, '').replace('<svg ', `<svg width="${px}" height="${px}" `));
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, px, px); res(c.toDataURL('image/png')); } catch (e) { rej(e); } };
    img.onerror = () => rej(new Error('render failed')); img.src = url;
  });
}
