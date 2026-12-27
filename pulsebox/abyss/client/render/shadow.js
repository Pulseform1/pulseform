// One shadow map from the light above, around the camera. Things are drawn into it from a short list, not from the whole scene.
import * as THREE from 'three';
import { put, putW, SEA } from './sea.js'; import { depthMat } from './seamat.js';
const v = new THREE.Vector3(), M = new THREE.Matrix4(), B = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), I = new THREE.Matrix4();
export class Shadow {
  constructor(r) { this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.n = 0; this.on = false; this.at = new THREE.Vector3(1e9, 0, 0); }
  quality(size, radius, every) { this.every = every; this.radius = radius; if (this.size === size) return; this.size = size; this.rt?.dispose(); const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); SEA.tShadow.value = d; this.at.x = 1e9; this.r.initRenderTarget(this.rt); /* every material reads it, also when nothing is ever drawn into it: at night, and on the lowest setting */ }
  // list: meshes that throw a shadow. sun: the way to the light. k: how strong
  update(list, cam, sun, k) {
    putW(5, k); if (k < .02) return; const R = this.radius, far = this.at.distanceToSquared(cam) > 36; if (this.n++ % this.every && !far) return;
    const c = this.cam, t = 2 * R / this.size; M.lookAt(v.copy(sun), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)); const X = new THREE.Vector3().setFromMatrixColumn(M, 0), Y = new THREE.Vector3().setFromMatrixColumn(M, 1), Z = new THREE.Vector3().setFromMatrixColumn(M, 2), p = v.copy(cam), a = Math.round(p.dot(X) / t) * t, b = Math.round(p.dot(Y) / t) * t, z = p.dot(Z);
    c.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, z + 40); c.quaternion.setFromRotationMatrix(M); c.left = c.bottom = -R; c.right = c.top = R; c.near = 0; c.far = 95; c.updateProjectionMatrix(); c.updateMatrixWorld();
    I.multiplyMatrices(B, c.projectionMatrix).multiply(c.matrixWorldInverse); const e = I.elements; put(8, e[0], e[4], e[8], e[12]); put(9, e[1], e[5], e[9], e[13]); put(10, e[2], e[6], e[10], e[14] - .0012); put(11, 1 / this.size, cam.x, cam.z, 1 / (R * R * .92)); this.at.copy(cam);
    const r = this.r, old = []; for (const m of list) { old.push(m.material); m.material = m.userData.dep ||= depthMat(m.material); } this.scene.children = list; r.setRenderTarget(this.rt); r.clearDepth(); r.render(this.scene, c); list.forEach((m, i) => { m.material = old[i]; }); this.scene.children = [];
  }
}
