/* ==========================================================================
   Boot. ?gallery=<category>[&view=full|head|torso|legs|pfp] shows every asset of a category on a sample avatar
   (used to check assets by eye); otherwise the studio starts.
   ========================================================================== */
(function boot() {
  const q = new URLSearchParams(location.search), gal = q.get('gallery');
  if (gal) {
    if (q.get('tile')) document.documentElement.style.setProperty('--tile', q.get('tile') + 'px');
    const app = document.getElementById('app'), base = defaultConfig(), view = q.get('view') || 'full', seed = +(q.get('seed') || 0);
    if (q.get('skin')) base.skin = q.get('skin');
    if (q.get('cut')) window.AV_TEST_CUT = +q.get('cut');   /* preview hair as if under a hat with this brim line */
    for (const k of ['top', 'bottom', 'shoes', 'bg', 'frame']) if (q.get(k) && gal !== k) base[k] = { id: q.get(k) };
    const list = gal === 'random' ? Array.from({ length: +(q.get('n') || 24) }, (_, i) => ({ id: 'r' + i, name: 'Random ' + i, rnd: i + seed })) : AV.items[gal] || [];
    const pol = { owned: new Set(), disabled: new Set(), preview: true };
    app.innerHTML = `<div class="gal">${list.map(it => {
      let c = JSON.parse(JSON.stringify(base));
      if (it.rnd != null) c = randomConfig(null, [], { owned: new Set(CATS.flatMap(k => AV.items[k].map(x => k + ':' + x.id))), disabled: new Set() }, it.rnd);
      else if (['skin'].includes(gal)) c.skin = it.id;
      else if (BODY_KEYS[gal]) c.body[gal] = it.id;
      else if (FACE_KEYS[gal] || gal === 'shape') c.face[gal === 'shape' ? 'shape' : Object.keys(FACE_KEYS).find(k => FACE_KEYS[k] === gal)] = it.id;
      else if (gal === 'acc') c.acc[it.slot] = { id: it.id, c1: it.def.c1, c2: it.def.c2 };
      else c[gal] = { id: it.id, c1: it.def.c1, c2: it.def.c2, pat: it.def.pat || '' };
      if (q.get('hat') && gal !== 'hat') c.hat = { id: q.get('hat') };
      if (q.get('hair') && gal !== 'hair') c.hair = { id: q.get('hair'), c1: '#5a3a26' };
      const svg = gal === 'bg' || gal === 'frame' || view === 'pfp' ? pfpSvg(c, { shape: q.get('shape') || 'circle', size: 256 }) : avatarSvg(c, { view, fx: !q.get('nofx') });
      return `<figure>${svg}<figcaption>${esc(it.name)}${it.group ? ' · ' + esc(it.group) : ''}</figcaption></figure>`;
    }).join('')}</div>`;
    window.GALLERY_READY = true; return;
  }
  if (typeof startStudio === 'function') startStudio(); else document.getElementById('app').innerHTML = avatarSvg(defaultConfig(), { cls: 'big' });
  window.AV_READY = true;
})();
