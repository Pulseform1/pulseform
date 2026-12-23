/* ==========================================================================
   Poses for pictures (the home page banner): arms, hands and a little tilt.
   A pose is a render option (avatarSvg(cfg, { pose })); it is never saved in
   an avatar, so the studio and saved pictures keep the standard stance.
   Arm points are in body coordinates: shoulder (s), curve control (c, the
   elbow side) and wrist (w), for the left arm (L, the viewer's left) and the
   right arm (R). Leave a side out to keep it relaxed.
   ========================================================================== */
let RPOSE = null;
/* a fitter, stronger upper body for pictures (avatarSvg(cfg, { fit: 1 })): wider at the shoulders, narrower at the waist.
   The upper body is drawn in thin horizontal bands, each stretched a little differently, so the outline tapers smoothly. */
let RFIT = 0;
function fitBands(s, uid, ctx) {
  if (!RFIT || !s) return s;
  const A = 1 + .12 * RFIT, W = 1 - .15 * RFIT, y0 = 316, y1 = 462, n = 60, st = (y1 - y0) / n;
  const sx = y => { const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), e = t * t * (3 - 2 * t); return A + (W - A) * e; };
  if (!ctx.fitDone) { ctx.fitDone = 1; let d = ''; for (let i = -1; i <= n; i++) { const a = i < 0 ? -400 : y0 + i * st, b = i === n ? 1200 : y0 + (i + 1) * st; d += `<clipPath id="${uid}ft${i + 1}"><rect x="-400" y="${f1(a - .4)}" width="1200" height="${f1(b - a + .8)}"/></clipPath>`; } ctx.def(d); }
  let out = '';
  for (let i = -1; i <= n; i++) { const yc = i < 0 ? y0 : i === n ? y1 : y0 + (i + .5) * st; out += `<g clip-path="url(#${uid}ft${i + 1})" opacity=".999"><g transform="translate(200 0) scale(${sx(yc).toFixed(4)} 1) translate(-200 0)">${s}</g></g>`; }
  return out;
}
const POSES = {
  /* one hand on the hip (the viewer's left), the other relaxed */
  hip: { L: { c: [18, 388], w: [126, 440] }, tilt: -2, head: 4 },
  /* both hands on the hips */
  hips: { L: { c: [18, 388], w: [126, 440] }, R: { c: [382, 388], w: [274, 440] }, head: -3 },
  /* waving with the right arm (the viewer's right) */
  wave: { R: { c: [352, 330], w: [336, 232] }, tilt: 2, head: -5 },
  /* a relaxed lean with the weight on one side */
  lean: { L: { c: [90, 384], w: [112, 458] }, R: { c: [312, 392], w: [300, 466] }, tilt: 3.5, head: 6 },
  /* arms crossed over the chest: upper arms to the elbows, forearms drawn across on top */
  crossed: { L: { c: [104, 366], w: [118, 408] }, R: { c: [296, 366], w: [282, 408] }, crossed: true, head: 3 },
  /* fixing the tie with both hands (an iced-out watch on the wearer's right wrist, the viewer's left) */
  tie: { L: { c: [104, 474], w: [178, 348], watch: true }, R: { c: [296, 474], w: [222, 348] }, head: -3 },
  /* one arm flexed up to show the bicep, the other hand in the pocket */
  /* checking the watch: the forearm raised across the front, head turned toward it, the other hand in the pocket (watch on the wearer's left wrist, the viewer's right) */
  watch: { R: { c: [392, 384], w: [266, 314], watch: true }, L: { c: [28, 404], w: [142, 456], hide: true }, tilt: -1, head: 17 },
  flex: { R: { c: [392, 342], w: [352, 246], fist: true }, L: { c: [28, 404], w: [142, 456], hide: true }, tilt: -1.5, head: 6 },
  /* both hands in the pockets, elbows out */
  pockets: { L: { c: [40, 410], w: [150, 456], hide: true }, R: { c: [360, 410], w: [250, 456], hide: true }, head: 2 },
};
/* the arm of one side in the left-arm frame (the right arm is mirrored by the callers) */
function armGeo(s) {
  const d = { sx: G.shX, sy: G.shY, cx: G.armC, cy: G.armCY, wx: G.wristX, wy: G.wristY };
  const p = RPOSE && (s < 0 ? RPOSE.L : RPOSE.R); if (!p) return d;
  const m = x => s < 0 ? x : 400 - x;
  return { sx: d.sx, sy: d.sy, cx: m(p.c[0]), cy: p.c[1], wx: m(p.w[0]), wy: p.w[1] };
}
/* how a hand moves for a posed arm: to the new wrist, turned with the forearm */
function handT(s) {
  const p = RPOSE && (s < 0 ? RPOSE.L : RPOSE.R); if (!p) return '';
  const g = armGeo(s), m = x => s < 0 ? x : 400 - x;
  const a0 = Math.atan2(G.wristY - G.armCY, m(G.wristX) - m(G.armC)), a1 = Math.atan2(g.wy - g.cy, m(g.wx) - m(g.cx));
  return `translate(${f1(m(g.wx))} ${f1(g.wy)}) rotate(${f1((a1 - a0) * 180 / Math.PI)}) translate(${f1(-m(G.wristX))} ${-G.wristY})`;
}
/* crossed arms: both forearms across the chest in the sleeve colour, hands tucked at the far ends */
function crossedArmsSvg(ctx, cfg) {
  const it = cfg.top && cfg.top.id ? assetOf('top', cfg.top.id) : null, col = (cfg.top && cfg.top.c1) || (it && it.def.c1) || ctx.skin, skin = ctx.skin;
  const arm = (x0, y0, x1, y1, w) => { const d = `M${x0} ${y0}Q${(x0 + x1) / 2} ${Math.max(y0, y1) + 12} ${x1} ${y1}`; return limb(d, col, w, { ow: 5 }); };
  /* a hand gripping the other arm: the back of the hand with four knuckles */
  const hand = (x, y, s) => { const o = skinInk(skin); return P(`M${x - 11} ${y - 9}Q${x} ${y - 15} ${x + 11} ${y - 9}L${x + 12} ${y + 8}Q${x} ${y + 14} ${x - 12} ${y + 8}Z`, skin, { o, w: 2.2 }) +
    [-6, -2, 2, 6].map(dx => L(`M${x + dx} ${y + 2}l0 7`, o, 1.3, { op: .45 })).join('') + E(x - s * 12, y - 1, 5, 7, skin, { o, w: 2 }); };
  /* the lower forearm first, then the upper one, then the hands on the opposite upper arms */
  return arm(284, 412, 126, 398, 28) + arm(116, 400, 274, 386, 30) + hand(116, 376, -1) + hand(284, 376, 1);
}
