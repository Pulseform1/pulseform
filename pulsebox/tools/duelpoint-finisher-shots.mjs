// Duelpoint: pictures of a skin line's round-ending finisher, held at moments through it (tools/duelpoint-skin-process.md).
//   node tools/duelpoint-finisher-shots.mjs <line> <out prefix>
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, LINE, OUT] = process.argv;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 }); });
await p.goto('file://' + path.resolve('public/games/duelpoint.html')); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
await p.evaluate(() => { GAME.test.X.low = false; });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(500);
await p.evaluate(() => { const t = GAME.test; t.CFG.sites = 1; t.menuPlay(5); t.skipLoad(); t.UI.armory = false; });
await p.waitForTimeout(1500);
// the other players are hidden, and the finisher goes where you look, short of the first wall, so nothing stands in front of it
const at = await p.evaluate(line => { const t = GAME.test, X = t.X, me = t.M.fs[0], cam = X.camera, V = cam.position.constructor, d = new V(); t.UI.armory = false;
  const r0 = X.renderer.render.bind(X.renderer); X.renderer.render = (sc, c) => { X.agents.forEach(A => { A.visible = false; }); r0(sc, c); };   // (hidden right before every frame, after the game has placed them)
  cam.getWorldDirection(d); d.y = 0; d.normalize(); let dist = 8; const ray = new (window.THREE.Raycaster)(new V(cam.position.x, cam.position.y - .4, cam.position.z), d, .1, 12); ray.camera = cam; const hit = ray.intersectObjects(X.scene.children, true).find(h => h.object.isMesh && h.object.visible); if (hit) dist = Math.max(3, Math.min(8, hit.distance - 1.2));
  const x = me.x + d.x * dist, z = me.z + d.z * dist; window.DPFIN.hold(0); window.DPFIN.play(line, x, me.y || 0, z); return [x, z, dist]; }, LINE);
const frames = [];
for (const tt of (process.argv[4] || '.15,.45,.8,1.0,1.12,1.35').split(',').map(Number)) { await p.evaluate(tt => window.DPFIN.hold(tt), tt); await p.waitForTimeout(700); const f = `${OUT}-${String(tt).replace('.', '')}.png`; await p.screenshot({ path: f, clip: { x: 340, y: 90, width: 640, height: 400 } }); frames.push(f); }
console.log(JSON.stringify(at), errs.slice(0, 4)); await b.close();
