// Small helpers around three.js for full-screen passes.
import * as THREE from 'three';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
export const passCam = new THREE.Camera(); passCam.updateProjectionMatrix = () => {};   // full-screen passes set their own positions
const cam = passCam, scene = new THREE.Scene(), mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; scene.add(mesh); scene.matrixWorldAutoUpdate = false;
export const VERT = 'out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
export const triangle = tri;
export function pass(frag, uniforms = {}, opt = {}) {
  const { out = 1, vert = VERT, ...o } = opt;
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; in vec2 vUv;\n${Array.from({ length: out }, (_, i) => `layout(location=${i}) out vec4 ${i ? 'o' + i : 'o0'};`).join('\n')}\n` + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, ...o });
}
export function draw(renderer, material, target, x, y, w, h) {
  mesh.material = material; const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target);
  const tile = w !== undefined && target;                       // only this rectangle, with coordinates of the whole target
  if (tile) { target.scissor.set(x, y, w, h); target.scissorTest = true; renderer.setRenderTarget(target); }
  renderer.render(scene, cam);
  if (tile) { target.scissor.set(0, 0, target.width, target.height); target.scissorTest = false; }
  renderer.autoClear = ac;
}
export const HF = THREE.HalfFloatType;
export function rt(w, h, o = {}) {
  return new THREE.WebGLRenderTarget(w, h, { type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace, ...o });
}
export const HASH = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec3 hash33(vec3 p3){ p3 = fract(p3 * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
float fbm2(vec2 p){ float a = .5, v = 0.; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
`;
