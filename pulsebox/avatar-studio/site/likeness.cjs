// The two banner leads, drawn to look like the owner and their friend: custom hair (not part of the creator's catalogue)
// and chosen faces. Used by crew.cjs; exported as a function that runs inside the studio page.
module.exports = function addLikeness() {
  if (AV.by.hair['me-fluffy']) return;
  /* blacked-out shades with straight lines: flat top bar, squared lenses, a straight bridge */
  addAsset('acc', { id: 'banner-shades', name: 'Straight black shades', group: 'Banner', slot: 'eyes', colors: [], def: {},
    draw: c => ({ front: ac_glasses(c, { kind: 'rect', frame: '#121418', fw: 6.5, lens: '#0b0c0f', lensOp: 1, dark: 1, grad: ac_sunGrad(c, 'r', '#0b0c0f') }) }) });
  /* 1: fluffy, textured hair pushed forward into a messy fringe; light brown with blonde frosted tips */
  addAsset('hair', { id: 'me-fluffy', name: 'Fluffy fringe', group: 'Banner', colors: ['Hair', 'Tips'], pal: 'hair', def: { c1: '#7a5a40', c2: '#dcc08f' }, top: 44, wide: 104,
    draw: c => {
      const R = rng(7), top = dome(30, 16, 172, 6, 18).map(([x, y], i) => i % 2 ? [x + (R() - .5) * 6, y + 8] : [x + (R() - .5) * 10, y - 8 - R() * 8]);
      const m = hp(ls([[112, 190]]), cs([[104, 166]].concat(top, [[296, 166]]), .5), ls([[288, 190], [200, 198]]));
      const tips = c.c2 || '#e8c27f';
      /* frosted ends: short light strokes only at the tips of the top spikes and of the fringe locks */
      const up = top.filter((p, i) => i % 2 === 0).map(([x, y]) => L(`M${f1(x)} ${f1(y + 14)}L${f1(x)} ${f1(y + 3)}`, tips, 5, { op: .7 })).join('');
      const down = [[136, 134], [160, 142], [186, 146], [212, 146], [238, 142], [262, 136]].map(([x, y]) => L(`M${x} ${y - 12}L${x + 1} ${y - 2}`, tips, 4.5, { op: .65 })).join('');
      const frost = up + down;
      return hairKit(c, {
        m, hl: lockLine([[278, 132], [250, 138], [216, 142], [182, 140], [150, 136], [124, 130]], 7, 14, -8, 9),
        tex: tx(c, [Qd([170, 80], [186, 108], [174, 140]), Qd([212, 72], [226, 104], [214, 142]), Qd([250, 84], [264, 112], [258, 140]), Qd([144, 96], [138, 120], [130, 140])]) + frost,
      });
    } });
  /* 2: thick, wavy (not curly) dark brown hair with volume on top and soft locks falling over the forehead */
  addAsset('hair', { id: 'friend-curls', name: 'Thick waves', group: 'Banner', colors: ['Hair'], pal: 'hair', def: { c1: '#3f2b20' }, top: 46, wide: 114,
    draw: c => {
      const waves = [[150, 74], [178, 64], [208, 62], [238, 66], [264, 78], [140, 104], [170, 96], [202, 92], [234, 96], [264, 106]]
        .map(([x, y], k) => `M${x - 8} ${y + 30}C${x - 20} ${y + 16} ${x + 8} ${y + 12} ${x - 2} ${y - 2}S${x + 10} ${y - 16} ${x + 2} ${y - 24}`);
      return hairKit(c, {
        m: capM(37, 21, 200, null, 2),   /* a little poofy */
        hl: hlJoin([288, 200], [112, 200], locksF([[288, 200], [284, 176], [278, 152]], 2, 8, 0, 4), locksF([[278, 146], [246, 140], [206, 144], [166, 140], [124, 146]], 6, 13, -3, 9), locksF([[124, 152], [116, 176], [112, 200]], 2, 8, 0, 8)),
        tex: tx(c, waves) + shine(c, 28, 16, 150, 100),
      });
    } });
};
/* the two faces (after applyGender): a squarer jaw, strong shading, and blacked-out wayfarer shades */
module.exports.faces = {
  me(c) { c.skin = 's07'; c.hair = { id: 'me-fluffy', c1: '#7a5a40', c2: '#dcc08f' }; Object.assign(c.face, { shape: 'angular', eyes: 'narrow', brows: 'straight', browColor: '#5a3a26', mouth: 'lips-closed', expr: 'neutral', def: 'strong', eyeSize: 'small' }); c.acc.eyes = { id: 'banner-shades' }; },
  friend(c) { c.skin = 's09'; c.hair = { id: 'friend-curls', c1: '#3f2b20' }; Object.assign(c.face, { shape: 'angular', eyes: 'hooded', brows: 'natural', browColor: '#1b1412', mouth: 'lips-closed', expr: 'neutral', def: 'strong', eyeSize: 'small' }); c.acc.eyes = { id: 'banner-shades' }; },
};
