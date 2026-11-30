// Duelpoint: the checks every Mythic and Paragon skin must pass (tools/duelpoint-skin-process.md), on every weapon:
// floating parts, a barrel that looks disconnected, a crooked muzzle, the muzzle tip, the sight and rails (the older
// audit), size against the plain weapon and the drawing budget. Then the pictures a person checks: every side, and
// close-ups of the spots that go wrong.
//   node tools/duelpoint-skin-qa.mjs <line[,line...]> [out dir] [guns=all] [pics=1] [q=low]
// Prints a table and writes <out>/<line>-sides.png and <out>/<line>-closeups.png. Exit code 1 if anything fails.
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const LINES = (process.argv[2] || 'voidline').split(','), OUT = process.argv[3] || '.', GUNS = process.argv[4] && process.argv[4] !== 'all' ? process.argv[4].split(',') : null, PICS = process.argv[5] !== '0';
const ALL = ['pip', 'wasp', 'quill', 'hammer', 'stub', 'gnat', 'hornet', 'breaker', 'thresher', 'mako', 'paladin', 'vesper', 'lancer', 'kite', 'longbow', 'torrent', 'knife'];
// sizes: the owner wants the outline broken (Nov 30), so a skin may stand out past the plain weapon: a little longer
// (fangs past the muzzle, spikes off the stock), deeper (a keel, a pommel) and wider (fins). The muzzle face itself stays put
const LIM = { meshes: 40, tris: 25000, mats: 28, len: [.97, 1.12], lenMm: 60, hgt: [.94, 1.45], widMm: 40, tip: .004, tipR: .009, reach: .03, neck: .015, crook: .0015 };
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto('file://' + path.resolve('public/games/duelpoint.html'), { timeout: 120000 });
await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 }); await p.waitForTimeout(300);
// the pictures show the full look (a test browser has no graphics card, so the game picks its fast look): q=low keeps that
const QLOW = process.argv.includes('q=low'); await p.evaluate(low => { GAME.test.X.low = low; }, QLOW);

// the analysis, in the page: G a built weapon, base the same weapon unskinned
await p.evaluate(LIM => {
  const THREE = window.THREE;
  window.SKINQA = (G, base) => {
    G.updateMatrixWorld(true); base.updateMatrixWorld(true);
    const ud = G.userData, bo = ud.bore || { y: .03, z: -(ud.len || .3), r: .012 }, bb0 = base.userData.bore || bo, by = bo.y, melee = ud.k === 'knife';
    const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const meshes = []; G.traverse(o => { if (o.isMesh && !o.isSprite && o.geometry && o.geometry.attributes.position && vis(o)) meshes.push(o); });
    const glowy = o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; return ms.every(m => m.transparent && (m.blending === THREE.AdditiveBlending || m.opacity < .6)); };
    const solid = meshes.map(o => !glowy(o) && !o.userData.live && !o.userData.acc);
    // budget
    const mats = new Set(); let tris = 0; for (const o of meshes) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m)); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; }
    // surface samples, about one per square millimetre, in world space
    const S = 1e-3, pts = [], owner = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), q = new THREE.Vector3();
    meshes.forEach((o, mi) => { const g = o.geometry, pa = g.attributes.position, ix = g.index, n = ix ? ix.count : pa.count;
      for (let t = 0; t < n; t += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pa, ix ? ix.getX(t + k) : t + k).applyMatrix4(o.matrixWorld);
        e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); const na = Math.min(200, Math.ceil(e1.length() / S)), nb = Math.min(200, Math.ceil(e2.length() / S));
        for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { if (i / na + j / nb > 1.0001) break; q.copy(v[0]).addScaledVector(e1, i / na).addScaledVector(e2, j / nb); pts.push(q.x, q.y, q.z); owner.push(mi); } } });
    // floating parts: pieces whose surfaces come within 1.5 mm of each other are joined; anything not joined to the
    // biggest group floats. A glowing, see-through effect that floats is noted; a solid piece that floats fails
    const par = meshes.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, uni = (a, c) => { a = find(a); c = find(c); if (a !== c) par[a] = c; };
    const VX = 1.5e-3, OFF = 2048, KK = 4096, key = (x, y, z) => (Math.floor(x / VX) + OFF) + (Math.floor(y / VX) + OFF) * KK + (Math.floor(z / VX) + OFF) * KK * KK, cell = new Map();
    for (let i = 0; i < owner.length; i++) { const k = key(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]), c = cell.get(k); if (c === undefined) cell.set(k, owner[i]); else if (c !== owner[i]) uni(c, owner[i]); }
    for (const [k, mi] of cell) { const x = k % KK, y = Math.floor(k / KK) % KK, z = Math.floor(k / KK / KK); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dy && !dz) continue; const c = cell.get((x + dx) + (y + dy) * KK + (z + dz) * KK * KK); if (c !== undefined && c !== mi) uni(c, mi); } }
    const size = new Map(); for (let i = 0; i < owner.length; i++) { const r = find(owner[i]); size.set(r, (size.get(r) || 0) + 1); }
    let main = -1, best = -1; for (const [r, n] of size) if (n > best) { best = n; main = r; }
    const floating = [], noted = [];
    meshes.forEach((o, i) => { if (find(i) === main) return; const bx = new THREE.Box3().setFromObject(o), c = bx.getCenter(new THREE.Vector3()), s = bx.getSize(new THREE.Vector3()); const d = { at: [c.x, c.y, c.z].map(n => +(n * 1000).toFixed(0)), size: [s.x, s.y, s.z].map(n => +(n * 1000).toFixed(0)), mat: (o.material.name || o.material.type || '').slice(0, 20) };
      if (o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width < .01) return;   // (idle particles: they drift by design)
      if (glowy(o) || o.userData.live) noted.push(d); else floating.push(d); });
    // the barrel: the outline round the bore, slice by slice, from the muzzle back to the trigger
    const res = { meshes: meshes.length, tris: Math.round(tris), mats: mats.size, floating, noted, necks: [], crook: 0, tip: 0 };
    if (!melee) {
      const z0 = bo.z - .01, z1 = -.06, n = Math.max(1, Math.round((z1 - z0) / .001)), R = new Float32Array(n + 1), X0 = new Float32Array(n + 1).fill(9), X1 = new Float32Array(n + 1).fill(-9), Y0 = new Float32Array(n + 1).fill(9), Y1 = new Float32Array(n + 1).fill(-9);
      let tipZ = 9, reachZ = 9; for (let i = 0; i < owner.length; i++) { if (!solid[owner[i]]) continue; const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2]; if (Math.hypot(x, y - by) < LIM.tipR) tipZ = Math.min(tipZ, z); if (Math.hypot(x, y - by) < .08) reachZ = Math.min(reachZ, z); if (z < z0 || z > z1) continue; const r = Math.hypot(x, y - by); if (r > .06) continue; const s = Math.round((z - z0) / .001); if (r > R[s]) R[s] = r; if (r < .022) { if (x < X0[s]) X0[s] = x; if (x > X1[s]) X1[s] = x; } if (y < Y0[s]) Y0[s] = y; if (y > Y1[s]) Y1[s] = y; }
      res.tip = +((tipZ - bb0.z) * 1000).toFixed(1); res.reach = +((reachZ - bb0.z) * 1000).toFixed(1);
      // a dip shorter than 15 mm between two parts both 1.6 times as thick looks like a gap
      for (let s = 1; s < n; s++) { if (!(R[s] > 0)) continue; const before = Math.max(...R.slice(Math.max(0, s - 20), s)); let e = s; while (e < n && R[e] > 0 && R[e] < before / 1.6) e++; if (e === s) continue; const after = Math.max(...R.slice(e, Math.min(n + 1, e + 20)));
        const len = (e - s) * .001; if (R[s] < before / 1.6 && R[s] < after / 1.6 && len < LIM.neck && len >= .003) { res.necks.push({ at: +((z0 + s * .001) * 1000).toFixed(0), len: +(len * 1000).toFixed(0), r: +(R[s] * 1000).toFixed(1), around: [+(before * 1000).toFixed(1), +(after * 1000).toFixed(1)] }); s = e; } }
      // a comb (heat-sink fins, teeth): three or more short dips at a steady pitch is a pattern, not a gap
      { const N = res.necks, keep = []; for (let i = 0; i < N.length; i++) { let j = i; while (j + 1 < N.length && N[j + 1].at - N[j].at <= 12 && N[j + 1].len <= 6) j++; if (j - i >= 2 && N[i].len <= 6) { res.combs = (res.combs || 0) + (j - i + 1); i = j; } else keep.push(N[i]); } res.necks = keep; }
      // the muzzle end: straight down the middle (left and right the same) over its first 12 mm (the muzzle cap: a sleeve
      // twisted on purpose further back is not a crooked barrel), the barrel itself (within
      // 22 mm of its line: an ornament off to one side, a lure or a card, is not a crooked barrel)
      for (let s = 0; s < 12 && s <= n; s++) if (X1[s] > X0[s]) res.crook = Math.max(res.crook, Math.abs((X0[s] + X1[s]) / 2));
      res.crook = +(res.crook * 1000).toFixed(2);
    }
    // size against the plain weapon
    const b1 = new THREE.Box3(); meshes.forEach((o, i) => { if (solid[i]) b1.expandByObject(o); }); const b0 = new THREE.Box3().setFromObject(base), s1 = b1.getSize(new THREE.Vector3()), s0 = b0.getSize(new THREE.Vector3());
    res.len = +(s1.z / s0.z).toFixed(3); res.hgt = +(s1.y / s0.y).toFixed(3); res.wid = +(s1.x / s0.x).toFixed(3); res.widMm = +((s1.x - s0.x) * 1000).toFixed(0); res.lenMm = +((s1.z - s0.z) * 1000).toFixed(0); res.melee = melee;
    res.audit = ud.audit ? { rail: ud.audit.rail, bore: ud.audit.bore, front: ud.audit.front, sight: ud.audit.sight } : null;
    return res;
  };
}, LIM);

const report = {}; let fails = 0;
for (const line of LINES) {
  const guns = GUNS || ALL;
  const rows = await p.evaluate(([line, guns]) => { window.DP_AUDIT = 1; const t = GAME.test, out = [];
    for (const k of guns) { let G, base; try { G = t.gunModel(k, { skin: line + ':' + k }); base = t.gunModel(k); } catch (e) { out.push({ k, error: e.message }); continue; }
      G.traverse(o => { if (o.userData && o.userData.anim) try { o.userData.anim(o, 1.3, .016); } catch (e) {} });
      const r = window.SKINQA(G, base); r.k = k; out.push(r);
      for (const g of [G, base]) g.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); }
    return out; }, [line, guns]);
  console.log(`\n== ${line}`);
  for (const r of rows) {
    if (r.error) { console.log(r.k.padEnd(9), 'BUILD FAILED', r.error); fails++; continue; }
    const bad = [];
    if (r.floating.length) bad.push(`${r.floating.length} floating ${JSON.stringify(r.floating.slice(0, 2))}`);
    if (r.necks.length) bad.push(`gap in the barrel ${JSON.stringify(r.necks.slice(0, 2))}`);
    if (r.crook > LIM.crook * 1000) bad.push(`muzzle off centre ${r.crook} mm`);
    if (Math.abs(r.tip) > LIM.tip * 1000) bad.push(`muzzle face ${r.tip} mm from the original`); if (r.reach < -LIM.reach * 1000) bad.push(`something reaches ${-r.reach} mm past the muzzle`);
    if (r.audit && (r.audit.rail || r.audit.bore || r.audit.front || r.audit.sight)) bad.push(`touches ${JSON.stringify(r.audit)}`);
    if (!r.melee) { if ((r.len < LIM.len[0] && r.lenMm < -8) || (r.len > LIM.len[1] && r.lenMm > LIM.lenMm)) bad.push(`length x${r.len} (${r.lenMm} mm)`); if (r.hgt < LIM.hgt[0] || r.hgt > LIM.hgt[1]) bad.push(`height x${r.hgt}`); if (r.widMm > LIM.widMm) bad.push(`${r.widMm} mm wider (x${r.wid})`); }
    if (r.meshes > LIM.meshes) bad.push(`${r.meshes} meshes`); if (r.tris > LIM.tris) bad.push(`${r.tris} triangles`); if (r.mats > LIM.mats) bad.push(`${r.mats} materials`);
    fails += bad.length ? 1 : 0;
    console.log(r.k.padEnd(9), bad.length ? 'FAIL' : 'ok  ', `${r.meshes}m ${r.tris}t ${r.mats}mat  L${r.len} H${r.hgt} +${r.widMm}mm wide  face ${r.tip}mm reach ${-r.reach}mm`, r.noted.length ? `(${r.noted.length} glow pieces float)` : '', bad.length ? '\n          ' + bad.join('\n          ') : '');
  }
  report[line] = rows;
  if (!PICS) continue;
  // the pictures: every side, then the close-ups
  for (const [sheet, views, CW] of [['compare', ['plain', 'left', 'three'], 560], ['hero', ['three', 'left'], 640], ['sides', ['right', 'left', 'top', 'under', 'front', 'back', 'three', 'ads'], 300], ['closeups', ['muzzle', 'sight', 'join', 'grip', 'mag', 'fore'], 300]]) {
    const url = await p.evaluate(async ([line, guns, views, CW]) => {
      const t = GAME.test, X = t.X, THREE = window.THREE, cw = CW, ch = Math.round(CW / 1.5), lab = 90, W = lab + cw * views.length, H = 34 + ch * guns.length, out = document.createElement('canvas'); out.width = W; out.height = H;
      const g = out.getContext('2d'); g.fillStyle = '#14181f'; g.fillRect(0, 0, W, H); g.fillStyle = '#9fe'; g.font = 'bold 15px sans-serif'; views.forEach((vw, j) => g.fillText(vw, lab + j * cw + 8, 22));
      const rr = X.renderer, rt = new THREE.WebGLRenderTarget(cw * 2, ch * 2); rt.texture.encoding = THREE.sRGBEncoding; const buf = new Uint8Array(cw * 2 * ch * 2 * 4), cv = document.createElement('canvas'); cv.width = cw * 2; cv.height = ch * 2; const cx = cv.getContext('2d');
      for (let i = 0; i < guns.length; i++) {
        const k = guns[i], sc = new THREE.Scene(), gm = t.gunModel(k, { skin: line + ':' + k }), plain = views.includes('plain') ? t.gunModel(k) : null; sc.add(gm); gm.traverse(o => { if (o.userData && o.userData.anim) try { o.userData.anim(o, 1.3, .016); } catch (e) {} });
        if (X.env) sc.environment = X.env; sc.add(new THREE.HemisphereLight('#dfe8ff', '#2a2620', .55)); const kl = new THREE.DirectionalLight('#fff1dc', 1.9); kl.position.set(2, 3, 2.5); sc.add(kl); const rl = new THREE.DirectionalLight('#bfe4ff', 1.5); rl.position.set(-2.5, 1.5, -2.5); sc.add(rl); const fl = new THREE.DirectionalLight('#ffd9b0', .5); fl.position.set(1.5, -1.5, 1); sc.add(fl);
        g.fillStyle = i % 2 ? '#1a1f28' : '#14181f'; g.fillRect(0, 34 + i * ch, W, ch); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(k, 10, 34 + i * ch + 24);
        const bb = new THREE.Box3().setFromObject(gm), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()), ud = gm.userData, bo = ud.bore || { y: .03, z: bb.min.z }, sight = ud.sight || .09, grip = ud.grip || [0, -.07, .02], mag = ud.parts && ud.parts.mag;
        for (let j = 0; j < views.length; j++) {
          const vw = views[j], tf = Math.tan(11 * Math.PI / 180), fit = (a, b) => Math.max(a / (2 * tf * cw / ch), b / (2 * tf)) * 1.12, R2 = vw === 'top' || vw === 'under' ? fit(s.z, s.x) + s.y / 2 : vw === 'front' || vw === 'back' ? fit(s.x, s.y) * 1.4 + s.z / 2 : fit(s.z, s.y) + s.x / 2, cam = new THREE.PerspectiveCamera(22, cw / ch, .002, 20); let tg = c.clone();
          const far = (d, at, fov = 22) => { cam.fov = fov; cam.position.copy(at).add(d); tg = at; };
          gm.visible = vw !== 'plain'; if (plain) { if (vw === 'plain') sc.add(plain); else sc.remove(plain); }
          if (vw === 'right') far(new THREE.Vector3(R2, 0, 0), c); else if (vw === 'left' || vw === 'plain') far(new THREE.Vector3(-R2, 0, 0), c); else if (vw === 'top') far(new THREE.Vector3(.0001, R2, 0), c);
          else if (vw === 'under') far(new THREE.Vector3(.0001, -R2, 0), c); else if (vw === 'front') far(new THREE.Vector3(.0001, .0, -R2), c); else if (vw === 'back') far(new THREE.Vector3(.0001, .0, R2), c);
          else if (vw === 'three') far(new THREE.Vector3(R2 * .72, R2 * .36, -R2 * .62), c);
          else if (vw === 'ads') { cam.fov = 34; cam.position.set(0, sight, .22); tg = new THREE.Vector3(0, sight, -2); }
          else if (false) {}
          const cs = Math.min(1.1, Math.max(.45, s.z / .75));
          if (vw === 'muzzle') { const at = new THREE.Vector3(0, bo.y, bo.z + .03); far(new THREE.Vector3(.12, .05, -.07).multiplyScalar(cs), at, 30); }
          else if (vw === 'sight') { const at = new THREE.Vector3(0, sight - .02, -.03); far(new THREE.Vector3(.17, .08, .02).multiplyScalar(cs), at, 30); }
          else if (vw === 'join') { const at = new THREE.Vector3(0, bo.y - .01, Math.min(bb.max.z - .05, .14)); far(new THREE.Vector3(.2, .06, .1).multiplyScalar(cs), at, 30); }
          else if (vw === 'grip') { const at = new THREE.Vector3(0, -.04, .0); far(new THREE.Vector3(.2, -.03, .06).multiplyScalar(cs), at, 30); }
          else if (vw === 'mag') { const at = mag ? new THREE.Box3().setFromObject(mag).getCenter(new THREE.Vector3()) : new THREE.Vector3(0, -.06, -.1); far(new THREE.Vector3(-.2, -.04, -.04).multiplyScalar(cs), at, 30); }
          else if (vw === 'fore') { const at = new THREE.Vector3(0, bo.y, (bo.z + .0) * .55); far(new THREE.Vector3(-.16, .1, -.05).multiplyScalar(cs), at, 32); }
          cam.up.set(0, 1, 0); if (vw === 'top' || vw === 'under') cam.up.set(-1, 0, 0); cam.lookAt(tg); { const d = cam.position.distanceTo(tg); cam.near = Math.max(.003, d * .2); cam.far = d * 4; } cam.updateProjectionMatrix();
          const prev = rr.getRenderTarget(); rr.setRenderTarget(rt); rr.setClearColor(0x161b24, 1); rr.clear(); rr.render(sc, cam); rr.readRenderTargetPixels(rt, 0, 0, cw * 2, ch * 2, buf); rr.setRenderTarget(prev);
          const id = cx.createImageData(cw * 2, ch * 2); for (let y = 0; y < ch * 2; y++) id.data.set(buf.subarray((ch * 2 - 1 - y) * cw * 2 * 4, (ch * 2 - y) * cw * 2 * 4), y * cw * 2 * 4); cx.putImageData(id, 0, 0);
          g.drawImage(cv, lab + j * cw + 1, 34 + i * ch + 1, cw - 2, ch - 2);
        }
        for (const q of [gm, plain]) if (q) q.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
      }
      rt.dispose(); return out.toDataURL('image/png');
    }, [line, guns, views, CW]);
    const f = path.join(OUT, `${line}-${sheet}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', f);
  }
}
fs.writeFileSync(path.join(OUT, 'qa-report.json'), JSON.stringify(report, null, 1));
console.log(fails ? `\n${fails} weapon(s) fail` : '\nall pass', errs.length ? '\nerrors: ' + errs.slice(0, 4).join(' | ') : '');
await b.close(); process.exit(fails ? 1 : 0);
