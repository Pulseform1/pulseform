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
  /* 2: thick dark brown curls with volume on top, curls over the forehead */
  addAsset('hair', { id: 'friend-curls', name: 'Thick curls', group: 'Banner', colors: ['Hair'], pal: 'hair', def: { c1: '#3f2b20' }, top: 42, wide: 116,
    draw: c => {
      /* loose waves rather than tight curls: bigger, softer bumps on the outline and S-shaped strands inside */
      const m = curlyM(30, 18, 196, 32, 4);
      const waves = tx(c, [[150, 70], [182, 62], [214, 62], [246, 70], [134, 104], [166, 96], [200, 94], [234, 96], [266, 104], [150, 128], [250, 128]].map(([x, y]) => `M${x - 10} ${y + 22}C${x - 18} ${y + 8} ${x + 4} ${y + 6} ${x - 2} ${y - 8}`));
      return hairKit(c, { m, hl: curlHl([[284, 184], [276, 166], [268, 148], [252, 134], [228, 140], [200, 134], [172, 140], [148, 134], [132, 148], [124, 166], [116, 184]], 22, 6), tex: waves + curlyTex(c, 92, 40, 308, 190, 34, 10, 9) });
    } });
};
/* the two faces (after applyGender): a squarer jaw, strong shading, and blacked-out wayfarer shades */
module.exports.faces = {
  me(c) { c.skin = 's07'; c.hair = { id: 'me-fluffy', c1: '#7a5a40', c2: '#dcc08f' }; Object.assign(c.face, { shape: 'angular', eyes: 'narrow', brows: 'straight', browColor: '#5a3a26', mouth: 'lips-closed', expr: 'neutral', def: 'strong', eyeSize: 'small' }); c.acc.eyes = { id: 'banner-shades' }; },
  friend(c) { c.skin = 's09'; c.hair = { id: 'friend-curls', c1: '#3f2b20' }; Object.assign(c.face, { shape: 'angular', eyes: 'hooded', brows: 'natural', browColor: '#1b1412', mouth: 'lips-closed', expr: 'neutral', def: 'strong', eyeSize: 'small' }); c.acc.eyes = { id: 'banner-shades' }; },
};
