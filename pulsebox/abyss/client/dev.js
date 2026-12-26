// Development page: puts the camera anywhere at any hour and waits until everything is there. Used for screenshots and speed tests.
import * as THREE from 'three';
import { Renderer, PRESETS } from './render/renderer.js'; import { Workers, Terrain, groundMaterial, stoneMaterial, GROUND } from './world/terrain.js'; import { Assets } from './core/assets.js'; import { Flora } from './world/flora.js';
import { makeWorld } from '../shared/world.js'; import { timeOfHour } from '../shared/clock.js';
const base = 'abyss/';
window.THREE = THREE; window.shot = async o => {
  const c = document.getElementById('sea'); if (!window.R) { const p = { ...PRESETS[o.q || 'low'], ...(o.preset || {}) }; window.R = new Renderer(c, p, { preserve: true }); R.resize(innerWidth, innerHeight, true); window.W = makeWorld(); window.A = new Assets(R.r, base, p.tex); const g = await A.ground(GROUND); window.wk = new Workers(() => new Worker(base + WORKER_FILE)); window.T = new Terrain(R.scene, wk, groundMaterial(g), W); T.near = p.near; T.range = p.view + 30; window.F = new Flora(R.scene, wk, A, p, stoneMaterial(g)); window.R = R; if (o.flora !== false) await F.load(o.kinds || Flora.ALL); }
  const cam = R.camera, [x, y, z] = o.pos; cam.position.set(x, o.above ? W.height(x, z) + y : y, z); if (o.look) cam.lookAt(...o.look); else cam.rotation.set((o.pitch || 0) * Math.PI / 180, (o.yaw || 0) * Math.PI / 180, 0, 'YXZ'); cam.fov = o.fov || 68; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  await T.fill(cam.position); if (o.flora !== false) await F.settle(cam); if (o.before) await (0, eval)(o.before); const t = timeOfHour(o.hour ?? 11), L = R.light; L.water(W.waters(x, z, cam.position.y), 1); L.current(.8, .5, 1); R.shadowK = o.shadow ?? .8; const list = []; F.casters(list); R.casters = list; R.shadow.at.x = 1e9; L.update(t, cam.position, 1, { snap: true, dry: o.dry }); for (let i = 0; i < 2; i++) R.frame(); return { ...R.r.info.render, exp: +L.exp.toFixed(2), progs: R.r.info.programs.length };
};
window.ready = true;
