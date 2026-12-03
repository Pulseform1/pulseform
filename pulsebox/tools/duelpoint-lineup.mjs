// Duelpoint: every skin line on the same guns at the same angle, side by side ('plain' for the plain gun); add 'grey' to
// take the colour away and compare shapes only (tools/duelpoint-skin-plan.md); 'low' draws the fast look instead.
//   node tools/duelpoint-lineup.mjs <line,line,...> <gun,gun,...> <out.png> [grey|low]
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const LINES = process.argv[2].split(','), GUNS = process.argv[3].split(','), OUT = process.argv[4], GREY = process.argv[5] === 'grey', LOW = process.argv[5] === 'low';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage();
await p.goto('file://' + path.resolve('public/games/duelpoint.html')); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
const url = await p.evaluate(([lines, guns, grey, low]) => { const t = GAME.test, X = t.X, THREE = window.THREE; X.low = low; const cw = 420, ch = 190, lab = 96, out = document.createElement('canvas'); out.width = lab + cw * guns.length; out.height = ch * lines.length; const g = out.getContext('2d'); g.fillStyle = '#14181f'; g.fillRect(0, 0, out.width, out.height);
  const rr = X.renderer, rt = new THREE.WebGLRenderTarget(cw * 2, ch * 2); rt.texture.encoding = THREE.sRGBEncoding; const buf = new Uint8Array(cw * 2 * ch * 2 * 4), cv = document.createElement('canvas'); cv.width = cw * 2; cv.height = ch * 2; const cx = cv.getContext('2d'), flat = new THREE.MeshBasicMaterial({ color: '#c9ced8' });
  lines.forEach((ln, i) => { g.fillStyle = '#9fe'; g.font = 'bold 15px sans-serif'; g.fillText(ln, 8, i * ch + 24); guns.forEach((k, j) => { const sc = new THREE.Scene(), gm = t.gunModel(k, ln === 'plain' ? {} : { skin: ln + ':' + k }); sc.add(gm); gm.traverse(o => { if (o.userData && o.userData.anim) try { o.userData.anim(o, 1.3, .016); } catch (e) {} if (grey && o.isMesh) o.material = flat; });
    if (X.env) sc.environment = X.env; sc.add(new THREE.HemisphereLight('#dfe8ff', '#2a2620', .55)); const kl = new THREE.DirectionalLight('#fff1dc', 1.9); kl.position.set(-2, 3, 2.5); sc.add(kl);
    const bb = new THREE.Box3().setFromObject(gm), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()), tf = Math.tan(11 * Math.PI / 180), R2 = Math.max(s.z / (2 * tf * cw / ch), s.y / (2 * tf)) * 1.08 + s.x / 2, cam = new THREE.PerspectiveCamera(22, cw / ch, .01, 20); cam.position.set(c.x - R2, c.y, c.z); cam.lookAt(c);
    rr.setRenderTarget(rt); rr.setClearColor(0x161b24, 1); rr.clear(); rr.render(sc, cam); rr.readRenderTargetPixels(rt, 0, 0, cw * 2, ch * 2, buf); rr.setRenderTarget(null);
    const id = cx.createImageData(cw * 2, ch * 2); for (let y = 0; y < ch * 2; y++) id.data.set(buf.subarray((ch * 2 - 1 - y) * cw * 2 * 4, (ch * 2 - y) * cw * 2 * 4), y * cw * 2 * 4); cx.putImageData(id, 0, 0); g.drawImage(cv, lab + j * cw, i * ch, cw, ch); }); });
  return out.toDataURL('image/png'); }, [LINES, GUNS, GREY, LOW]);
fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); await b.close();
