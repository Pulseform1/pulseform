// Sun shadows in three layers: a sharp one around the player, a middle one for the beach, a wide one for the island.
// Follows three.js' SunLightShadow (MIT), with chosen split distances and an offset that grows with each layer's texel, so shadows start where feet touch the ground.
import * as THREE from 'three';
export const LAYERS = 3, FADE = .14;
const O = new THREE.Matrix4(), V = new THREE.Matrix4(), dir = new THREE.Vector3(), up = new THREE.Vector3(), c = new THREE.Vector3(), zero = new THREE.Vector3(), near = [0, 1, 2, 3].map(() => new THREE.Vector3()), far = near.map(() => new THREE.Vector3()), box = [...Array(8)].map(() => new THREE.Vector3());
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', swap = (a, b) => { if (C[k].includes(a)) C[k] = C[k].replace(a, b); else console.warn('sun shadow patch missing:', a.slice(0, 40)); };
  swap('#define SUN_LIGHT_CASCADES 2', '#define SUN_LIGHT_CASCADES ' + LAYERS);
  swap('vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );', '');
  swap('sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition', 'sunShadowMatrix[ cascadeOffset + i ] * vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * ( sunLightShadow.shadowNormalBias * cascade.w ), 1.0 )');
  /* the five filtered samples lie close enough together to be smooth by themselves; turning them by noise only added grain */
  swap('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', 'float phi = .7;'); }
// Instanced plants are not culled one by one, so each layer is told which lists can matter to it.
// Set on a mesh: userData.nearN = how many of its first instances stand close by; userData.skipFar = nothing in it is far enough away for the wide layer
export function layered(m) {
  let n = 0; m.onBeforeShadow = (r, o, view, cam) => { n = o.count; const i = cam.userData.layer, S = cam.userData.of; if (!S) return; if (i >= S.layers) o.count = 0; else if (i === 0) o.count = Math.min(n, S.low ? n : o.userData.nearN ?? n); else if (i === S.layers - 1 && o.userData.skipFar && !S.cross) o.count = 0; };
  m.onAfterShadow = (r, o) => { o.count = n; }; return m;
}
export class SunShadow extends THREE.LightShadow {
  constructor() {
    super(new THREE.OrthographicCamera(-5, 5, 5, -5, .5, 500)); this.isSunLightShadow = true; this.splits = [7, 32]; this.layers = LAYERS; this.low = false; this._cameras = []; this._matrices = []; this._frustums = []; this._cascadeData = []; this._viewportCount = LAYERS; this._frameExtents.set(LAYERS, 1);
    for (let i = 0; i < LAYERS; i++) { { const k = new THREE.OrthographicCamera(); k.userData = { layer: i, of: this }; this._cameras.push(k); } this._matrices.push(new THREE.Matrix4()); this._frustums.push(new THREE.Frustum()); this._cascadeData.push(new THREE.Vector4()); } while (this._viewports.length < LAYERS) this._viewports.push(new THREE.Vector4());
  }
  getCamera(i = 0) { return this._cameras[i]; } getMatrix(i = 0) { return this._matrices[i]; } getFrustum(i = 0) { return this._frustums[i]; }
  updateMatrices(light, view) {
    if (!view) return; const pad = Math.min(.25, (Math.ceil(this.radius) + 1) / this.mapSize.x), res = this.mapSize.x * (1 - 2 * pad), cam = this.camera, N = view.near, F = Math.max(N + 1e-6, Math.min(cam.far, view.far)), S = [N, ...this.splits.slice(0, this.layers - 1).map(s => Math.min(s, F * .9)), F]; for (let i = 0; i < LAYERS; i++) this._viewports[i].set(i + pad, pad, 1 - 2 * pad, 1 - 2 * pad);
    dir.setFromMatrixPosition(light.matrixWorld).negate().normalize(); up.set(0, 1, 0); if (Math.abs(up.dot(dir)) > .99) up.set(0, 0, 1); O.lookAt(zero, dir, up); V.copy(O).transpose().multiply(view.matrixWorld);
    const zn = view.reversedDepth ? 1 : -1; let top = -Infinity; for (let i = 0; i < 4; i++) { near[i].set(i < 2 ? 1 : -1, i === 0 || i === 3 ? 1 : -1, zn).applyMatrix4(view.projectionMatrixInverse); far[i].copy(near[i]).multiplyScalar(F / N).applyMatrix4(V); near[i].applyMatrix4(V); top = Math.max(top, near[i].z, far[i].z); } top += F;   // casters outside the view still throw shadows into it
    const reach = 10 * Math.sqrt(1 - dir.y * dir.y) / Math.max(.05, -dir.y); this.low = reach > 18; this.cross = this.layers < 3 || 17 + reach > this.splits[this.layers - 2];   /* towards evening a palm's shadow grows long enough to cross from one layer into the next */
    for (let i = 0; i < LAYERS; i++) {
      if (i >= this.layers) { this._cascadeData[i].set(1e9, 1e9, 1e9, 0); this._matrices[i].identity(); const k = this._cameras[i]; k.left = k.bottom = -.01; k.right = k.top = .01; k.near = 0; k.far = .01; k.position.set(0, 1e6, 0); k.updateProjectionMatrix(); k.updateMatrixWorld(); this._updateMatrix(k, this._matrices[i], this._frustums[i], this._viewports[i]); continue; }
      const a = i ? this._cascadeData[i - 1].z : N, b = S[i + 1], ka = (a - N) / (F - N), kb = (b - N) / (F - N); c.set(0, 0, 0); for (let j = 0; j < 4; j++) { c.add(box[j * 2].lerpVectors(near[j], far[j], ka)).add(box[j * 2 + 1].lerpVectors(near[j], far[j], kb)); } c.multiplyScalar(.125);
      let r = 0, lo = Infinity; for (const p of box) { r = Math.max(r, p.distanceToSquared(c)); lo = Math.min(lo, p.z); } r = Math.sqrt(r) / (1 - 1 / res); const tx = 2 * r / res; c.x = Math.round(c.x / tx) * tx; c.y = Math.round(c.y / tx) * tx; c.z = top + cam.near; c.applyMatrix4(O);
      this._cascadeData[i].set(i ? a : -1e10, b, b - FADE * (b - S[i]), tx); const k = this._cameras[i]; k.position.copy(c); k.quaternion.setFromRotationMatrix(O); k.left = k.bottom = -r; k.right = k.top = r; k.near = cam.near; k.far = top - lo + 2 * cam.near; k.coordinateSystem = cam.coordinateSystem; k._reversedDepth = cam.reversedDepth; k.updateProjectionMatrix(); k.updateMatrixWorld();
      this._updateMatrix(k, this._matrices[i], this._frustums[i], this._viewports[i]); this._matrices[i].elements[14] += (cam.reversedDepth ? 1 : -1) * tx * 1.1 / (k.far - k.near);
    }
  }
}
