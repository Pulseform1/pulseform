// Renders the SKYBREAK map art from the real game worlds and writes src/games/skybreak/06-mapart.js:
//   hero: a scenic view of each map (cards, loading screen)   top: a straight-down overview with airports, pads and rescue sites marked
// Needs a fresh build first (node tools/build-skybreak.mjs) and Playwright with Chromium. Run: node tools/skybreak-map-art.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), URL = 'file://' + path.join(ROOT, 'private-builds/skybreak.html');
const OUT = path.join(ROOT, 'src/games/skybreak/06-mapart.js');
// which view and light suits each map (A: behind the main runway looking along it, B: high over the edge looking across)
const PICK = { bay: ['B', 'day'], alps: ['A', 'day'], coral: ['B', 'day'], mesa: ['A', 'dusk'], sierra: ['A', 'day'], fjords: ['A', 'dusk'] };
const ONLY = process.argv.slice(2);
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function open(b, map, time, w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', e => console.error(map, 'page error:', e.message));
  await p.goto(URL + `?view=world&map=${map}&time=${time}&weather=clear`);
  await p.waitForFunction(() => window.SB_CAM && window.SB && SB.WORLD && SB.WORLD.runways && window.SB_WD && window.__gy, null, { timeout: 180000 });
  await p.evaluate(() => SB.setQuality && SB.setQuality('high'));
  await p.waitForTimeout(1500);
  return p;
}
(async () => {
  const b = await chromium.launch({ args: ARGS });
  /* rendering only some maps keeps the art already made for the others */
  let art = {}; try { if (ONLY.length) art = new Function(fs.readFileSync(OUT, 'utf8') + '\nreturn MAP_ART;')(); } catch (e) { art = {}; }
  for (const [map, [view, time]] of Object.entries(PICK)) {
    if (ONLY.length && !ONLY.includes(map)) continue;
    // the scenic view
    let p = await open(b, map, time, 1280, 720);
    await p.evaluate(view => {
      const W = SB.WORLD, rw = W.runways[0], fwd = y => [-Math.sin(y), -Math.cos(y)];
      let v;
      if (view === 'A') { const [fx, fz] = fwd(rw.yaw), d = rw.len / 2 + 1500; v = { x: rw.p.x - fx * d, z: rw.p.z - fz * d, y: rw.p.y + 330, yaw: rw.yaw, pitch: -.17 }; }
      else { const s = W.spawns[0]; v = { x: s.p.x * 1.15, z: s.p.z * 1.15, y: 1100, yaw: Math.atan2(s.p.x, s.p.z), pitch: -.3 }; }
      Object.assign(SB_CAM, v);
    }, view);
    await p.waitForTimeout(2200);
    const hero = await p.evaluate(() => {
      const G = SB.G; G.r.render(G.scene, G.cam);
      const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(G.r.domElement, 0, 0, 640, 360);
      return c.toDataURL('image/jpeg', .74);
    });
    await p.close();
    // the overview: an orthographic camera straight down over the whole map, no clouds, no haze, no shadows
    p = await open(b, map, 'day', 800, 800);
    const top = await p.evaluate(() => {
      const G = SB.G, W = SB.WORLD, D = window.SB_WD, S = W.size, N = 800, OUTN = 440;
      if (D.cloudMesh) D.cloudMesh.visible = false;
      /* fog banks, haze layers and weather sprites are see-through effects: hide them all (not the water) for a clean map */
      const hidden = []; G.scene.traverse(o => { const mt = o.material; if (!o.visible || !mt || o === D.waterMesh || Array.isArray(mt)) return; if ((mt.transparent && mt.depthWrite === false) || o.isPoints || o.isSprite) { o.visible = false; hidden.push(o); } });
      const fog = G.scene.fog; G.scene.fog = null; const cs = G.sun.castShadow; G.sun.castShadow = false;
      /* the camera sits just above the highest ground, so cloud layers higher up are out of the shot */
      let hi = W.water || 0; for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) hi = Math.max(hi, window.__gy(-S + 2 * S * i / 120, -S + 2 * S * j / 120));
      const cam = new THREE.OrthographicCamera(-S, S, S, -S, 1, hi + 2000); cam.position.set(0, hi + 120, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      if (D.waterMesh) D.waterMesh.position.set(0, W.water, 0);
      G.r.setSize(N, N, false); G.r.render(G.scene, cam);
      const c = document.createElement('canvas'); c.width = OUTN; c.height = OUTN; const x = c.getContext('2d'); x.drawImage(G.r.domElement, 0, 0, OUTN, OUTN);
      G.scene.fog = fog; G.sun.castShadow = cs; hidden.forEach(o => { o.visible = true; });
      const k = OUTN / (2 * S), px = p => [(p.x + S) * k, (p.z + S) * k];
      x.lineJoin = 'round';
      // runways: a crisp outline and an airport marker at each one
      for (const r of W.runways) {
        const [cx, cy] = px(r.p), dx = -Math.sin(r.yaw), dz = -Math.cos(r.yaw);
        x.save(); x.translate(cx, cy); x.rotate(Math.atan2(dz, dx)); x.fillStyle = 'rgba(30,32,36,.9)'; x.strokeStyle = '#ffffff'; x.lineWidth = 1.2;
        const L = Math.max(14, r.len * k), Wd = Math.max(3, r.w * k * 1.6); x.fillRect(-L / 2, -Wd / 2, L, Wd); x.strokeRect(-L / 2, -Wd / 2, L, Wd); x.restore();
      }
      const pin = (p, col, glyph, r = 7) => { const [cx, cy] = px(p); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); if (glyph) { x.fillStyle = '#fff'; x.font = `700 ${r * 1.3}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, cx, cy + .5); } };
      const seen = new Set(); for (const r of W.runways) { const key = r.ap || r.name; if (seen.has(key)) continue; seen.add(key); const [cx, cy] = px(r.p); pin({ x: r.p.x, z: r.p.z - 14 / k }, '#e8a33a', '✈', 9); }
      for (const d of W.pads || []) if (!W.runways.some(r => Math.hypot(r.p.x - d.p.x, r.p.z - d.p.z) < r.len * .6)) pin(d.p, '#3f7fd1', 'H', 5.5);
      for (const r of W.rescues || []) pin(r.p, '#ff6a2a', '!', 6.5);
      // north arrow and a 1 km scale bar
      x.fillStyle = 'rgba(12,14,16,.55)'; x.fillRect(OUTN - 34, 8, 26, 34); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(OUTN - 21, 12); x.lineTo(OUTN - 15, 26); x.lineTo(OUTN - 27, 26); x.closePath(); x.fill(); x.font = '700 10px sans-serif'; x.textAlign = 'center'; x.fillText('N', OUTN - 21, 36);
      const km = 1000 * k; x.fillStyle = 'rgba(12,14,16,.55)'; x.fillRect(8, OUTN - 26, km + 34, 18); x.fillStyle = '#fff'; x.fillRect(12, OUTN - 15, km, 3); x.fillRect(12, OUTN - 19, 2, 9); x.fillRect(12 + km - 2, OUTN - 19, 2, 9); x.textAlign = 'left'; x.fillText('1 km', 16 + km, OUTN - 12);
      const aps = new Set(W.runways.map(r => r.ap || r.name));
      return { img: c.toDataURL('image/jpeg', .78), info: { airports: aps.size, runways: W.runways.length, pads: (W.pads || []).length, rescues: (W.rescues || []).length, km: Math.round(S * 2 / 1000) } };
    });
    await p.close();
    art[map] = { hero, top: top.img, info: top.info };
    console.log(map, 'hero', Math.round(hero.length / 1024) + ' KB', 'top', Math.round(top.img.length / 1024) + ' KB', JSON.stringify(top.info));
  }
  await b.close();
  const js = '/* ---------- map art (generated by tools/skybreak-map-art.cjs; do not edit by hand) ----------\n' +
    '   Real renders of each map: hero = a scenic view (cards, loading screen), top = a straight-down overview with airports,\n' +
    '   helipads and rescue sites marked. Regenerate after changing a map: build, then run the tool. */\n' +
    'const MAP_ART = {\n' + Object.keys(PICK).filter(k => art[k]).map(k => [k, art[k]]).map(([k, v]) => `  ${k}: { info: ${JSON.stringify(v.info)}, hero: '${v.hero}', top: '${v.top}' },`).join('\n') + '\n};\n';
  fs.writeFileSync(OUT, js);
  console.log('wrote', path.relative(ROOT, OUT), Math.round(js.length / 1024) + ' KB');
})();
