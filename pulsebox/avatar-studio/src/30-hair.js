/* ==========================================================================
   Hair styles (see the hair contract in 70-render.js). Colours: c1 main, c2 second colour (tips, highlights, beads).
   ========================================================================== */
addAsset('hair', {
  id: 'short-crop', name: 'Short crop', group: 'Short', colors: ['Hair'], pal: 'hair', def: { c1: '#3f2b20' }, top: 68, wide: 92,
  draw(c) {
    const d = smooth([[116, 176], [110, 124], [138, 84], [200, 66], [262, 84], [290, 124], [284, 176], [274, 150], [252, 124], [222, 118], [200, 126], [176, 118], [148, 126], [126, 150]], true, .9);
    return { front: P(d, c.c1, { w: 3.6 }) + L('M156 96Q184 80 214 82', shade(c.c1, .3), 5, { op: .6 }) };
  },
});
