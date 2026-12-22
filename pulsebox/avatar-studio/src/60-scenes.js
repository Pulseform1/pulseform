/* ==========================================================================
   Profile picture backgrounds and frames (see 70-render.js).
   ========================================================================== */
addAsset('bg', {
  id: 'pulse-grad', name: 'Pulse gradient', group: 'Gradients', colors: ['Top', 'Bottom'], pal: 'bg', def: { c1: '#7b5cff', c2: '#29e0ff' },
  draw(c, x, y, w, h) { const id = c.uid + 'g'; return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.c1}"/><stop offset="1" stop-color="${c.c2}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`; },
});
addAsset('frame', {
  id: 'basic', name: 'Basic ring', group: 'Basic', colors: ['Colour'], pal: 'metal', def: { c1: '#c6ff3d' },
  draw(c, shape, S) { const w = S * .05; return shape === 'circle' ? `<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2 - w / 2}" fill="none" stroke="${c.c1}" stroke-width="${w}"/>` : `<rect x="${w / 2}" y="${w / 2}" width="${S - w}" height="${S - w}" rx="${S * .14 - w / 2}" fill="none" stroke="${c.c1}" stroke-width="${w}"/>`; },
});
