// Development page: puts the camera anywhere, at any hour and weather, and waits until everything is loaded. Used for screenshots.
import * as THREE from 'three';
import { Renderer, PRESETS } from './render/renderer.js';
import { Workers, Terrain, groundMaterial } from './world/terrain.js';
import { Assets, GROUND } from './core/assets.js';
import { Flora } from './world/flora.js';
import { makeWorld } from '../shared/world.js';
import { timeOfHour } from '../shared/clock.js';
import { weatherAt } from '../shared/weather.js';
const q = new URLSearchParams(location.search), base = 'abyss/';
window.shot = async o => {
  const c = document.getElementById('sea'); if (!window.R) { const t0 = performance.now(); const p = { ...PRESETS[o.q || 'high'], ...(o.preset || {}) }; window.R = new Renderer(c, p, { preserve: true }); R.resize(innerWidth, innerHeight, true); window.W = makeWorld(); window.A = new Assets(R.r, base); const g = await A.ground(GROUND); window.wk = new Workers(() => new Worker(base + WORKER_FILE)); window.T = new Terrain(R.scene, wk, groundMaterial(g), W); window.F = new Flora(R.scene, wk, A, W, R.r, R.q); if (o.flora !== false) await F.load(); console.log('init', Math.round(performance.now() - t0)); }
  const cam = R.camera; const [x, y, z] = o.pos; cam.position.set(x, o.above ? W.height(x, z) + y : y, z); if (o.look) cam.lookAt(...o.look); else cam.rotation.set((o.pitch || 0) * Math.PI / 180, (o.yaw || 0) * Math.PI / 180, 0, 'YXZ'); cam.fov = o.fov || 62; cam.updateProjectionMatrix();
  const t = timeOfHour(o.hour ?? 10, o.day || 0) + (o.add || 0), wx = { ...weatherAt(t, 1), cover: .32, storm: 0, rain: 0, wind: 5.5, swell: .8, haze: .7, ...(o.wx || {}) }; await T.fill(cam.position); if (o.flora !== false) await F.settle(cam); if (o.before) await window[o.before]?.(o);
  R.prepare(t, wx); R.exposure = 1; for (let i = 0; i < (o.frames || 2); i++) { R.environment(t + i / 60, wx); R.sea.update(t + i / 60); R.expose(9, cam.position.y < 0, Math.max(0, -cam.position.y)); R.frame(1 / 60); } return { rev: R.rev, info: { ...R.r.info.render }, exp: R.exposure, tiles: T.tiles.size };
};
window.ready = true;
