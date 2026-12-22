/* ==========================================================================
   Clothes: tops (with patterns), bottoms and shoes (see the contract in 70-render.js).
   ========================================================================== */
addPattern('solid', 'Solid', () => '');
addAsset('top', {
  id: 'tee', name: 'Classic tee', group: 'T-shirts', colors: ['Main', 'Trim'], def: { c1: '#2a9df4', c2: '#f4f5f7' },
  draw(c) {
    const o = ink(c.c1);
    return { body: limb('M124 312Q114 336 112 360', c.fill, 40, { o }) + limb('M276 312Q286 336 288 360', c.fill, 40, { o }) + P(G.torso, c.fill, { o }) + L('M176 292Q200 318 224 292', c.c2, 6) };
  },
});
addAsset('bottom', {
  id: 'jeans', name: 'Jeans', group: 'Pants', colors: ['Main'], def: { c1: '#2459d6' },
  draw(c) { const o = ink(c.c1); return { body: limb('M173 450L171 562', c.fill, 50, { o }) + limb('M227 450L229 562', c.fill, 50, { o }) + P('M132 436L268 436L270 474L130 474Z', c.fill, { o }) }; },
});
addAsset('shoes', {
  id: 'sneakers', name: 'Sneakers', group: 'Sneakers', colors: ['Main', 'Sole'], def: { c1: '#f4f5f7', c2: '#363c45' },
  draw(c) { const f = s => { const x = s < 0 ? 168 : 232; return P(`M${x - 24} 588Q${x - 26} 566 ${x - 6} 562L${x + 14} 562Q${x + 30} 572 ${x + 30} 588Z`, c.c1) + L(`M${x - 25} 588L${x + 30} 588`, c.c2, 6); }; return { body: f(-1) + f(1) }; },
});
