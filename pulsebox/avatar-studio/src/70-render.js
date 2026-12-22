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
  const hc = cfg.hair && cfg.hair.c1 || '#3f2b20';
  return {
    uid, cfg, skin, face: cfg.face, hair, hat, top, G, defs, def: s => defs.push(s),
    browCol: hair && hair.bald ? shade(hc, -.15) : shade(hc, isDark(hc) ? .05 : -.25),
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
function avatarInner(cfg, uid) {
  const ctx = mkCtx(cfg, uid), A = cfg.acc || {};
  const hair = drawItem(ctx, 'hair', cfg.hair), hat = drawItem(ctx, 'hat', cfg.hat), top = drawItem(ctx, 'top', cfg.top);
  const bot = drawItem(ctx, 'bottom', cfg.bottom), shoes = drawItem(ctx, 'shoes', cfg.shoes);
  const acc = Object.keys(A).filter(k => A[k] && A[k].id).map(k => drawItem(ctx, 'acc', A[k]));
  const L_ = (k, list) => list.map(x => x[k] || '').join('');
  /* hair under a hat: hidden above the brim line (bald and buzz styles are never clipped) */
  let hb = hair.back || '', hf = hair.front || '';
  if (ctx.cut != null && ctx.hair && ctx.hair.hatClip !== false) {
    ctx.def(`<clipPath id="${uid}hat"><rect x="-50" y="${ctx.cut}" width="500" height="700"/></clipPath>`);
    hb = g(hb, `clip-path="url(#${uid}hat)"`); hf = g(hf, `clip-path="url(#${uid}hat)"`);
  }
  const x = assetOf('expr', cfg.face.expr);
  const body = [
    L_('back', acc), hat.back || '', hb, top.back || '',
    bodySkinSvg(ctx), bot.body || '', shoes.body || '',
    neckSvg(ctx), top.body || '', L_('body', acc), handsSvg(ctx),
    earSvg(cfg.face.ears, ctx.skin, -1), earSvg(cfg.face.ears, ctx.skin, 1), headSvg(ctx), faceSvg(ctx), L_('face', acc),
    hf, L_('front', acc), hat.front || '', L_('float', acc), x && x.extra ? exprExtra(x.extra) : '',
  ].join('');
  return { defs: ctx.defs.join(''), body };
}
const VIEWS = { full: [0, 0, 400, 600], pfp: G.pfp, head: [90, 40, 220, 220], face: [130, 130, 140, 140], torso: [70, 230, 260, 260], legs: [100, 420, 200, 190] };
function avatarSvg(cfg, o = {}) {
  const uid = 'a' + (++RUID).toString(36) + '_', v = o.box || VIEWS[o.view || 'full'], { defs, body } = avatarInner(cfg, uid);
  let bg = '';
  if (o.bg && cfg.bg && cfg.bg.id) { const b = assetOf('bg', cfg.bg.id); if (b) { const c = { uid: uid + 'bg', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, def: s => s, item: b }; try { bg = b.draw(c, v[0], v[1], v[2], v[3]); } catch (e) { console.error(e); } } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}"${o.cls ? ` class="${o.cls}"` : ''} role="img" aria-label="Avatar"><defs>${defs}</defs>${bg}${body}</svg>`;
}
/* the profile picture: background, head and shoulders, frame; S x S, circle or square */
function pfpSvg(cfg, o = {}) {
  const S = o.size || 256, shape = o.shape || 'circle', uid = 'p' + (++RUID).toString(36) + '_', [vx, vy, vw] = G.pfp, k = S / vw;
  const { defs, body } = avatarInner(cfg, uid);
  const b = cfg.bg && cfg.bg.id ? assetOf('bg', cfg.bg.id) : null, fr = cfg.frame && cfg.frame.id ? assetOf('frame', cfg.frame.id) : null;
  let bg = `<rect width="${S}" height="${S}" fill="#1d2231"/>`;
  if (b) try { bg = b.draw({ uid: uid + 'bg', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, item: b }, 0, 0, S, S); } catch (e) { console.error(e); }
  let frame = '';
  if (fr) try { frame = fr.draw({ uid: uid + 'fr', c1: cfg.frame.c1 || fr.def.c1, c2: cfg.frame.c2 || fr.def.c2, anim: o.anim !== false && cfg.frame.anim !== false, item: fr }, shape, S); } catch (e) { console.error(e); }
  const clip = shape === 'circle' ? `<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}"/>` : `<rect width="${S}" height="${S}" rx="${S * .14}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"${o.cls ? ` class="${o.cls}"` : ''} role="img" aria-label="Profile picture"><defs>${defs}<clipPath id="${uid}clip">${clip}</clipPath></defs>` +
    `<g clip-path="url(#${uid}clip)">${bg}<g transform="scale(${k}) translate(${-vx} ${-vy})">${body}</g></g>${frame}</svg>`;
}
/* rasterise an SVG string to a PNG data URL (for the stored profile picture) */
function svgToPng(svg, px) {
  return new Promise((res, rej) => {
    const img = new Image(), url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/class="av-anim[^"]*"/g, '').replace('<svg ', `<svg width="${px}" height="${px}" `));
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, px, px); res(c.toDataURL('image/png')); } catch (e) { rej(e); } };
    img.onerror = () => rej(new Error('render failed')); img.src = url;
  });
}
