// A person: skinned model, shared animation clips with cross-fades, arm reach (IK) and things held in the hand.
import * as THREE from 'three';
import { patch } from '../render/materials.js';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion();
let CLIPS = null;
export async function loadClips(assets) { if (!CLIPS) { const g = await assets.model('anims'); CLIPS = Object.fromEntries(g.animations.map(c => [c.name, c])); } return CLIPS; }
export class Character {
  constructor(gltf, clips, o = {}) {
    this.o = o; this.root = new THREE.Group(); this.model = o.clone ? o.clone(gltf.scene) : gltf.scene; this.root.add(this.model); this.bones = {}; this.lods = [[], []]; this.model.traverse(n => { if (n.isBone) this.bones[n.name] = n; if (n.isSkinnedMesh) { n.frustumCulled = false; n.castShadow = true; n.receiveShadow = true; const l = /_LOD1/.test(n.name) || /_LOD1/.test(n.parent?.name || '') ? 1 : 0; this.lods[l].push(n); for (const m of [].concat(n.material)) { if (m.transparent) { m.transparent = false; m.alphaTest = m.alphaTest || .4; } patch(m, { wet: false, fragRough: 'roughnessFactor = mix(roughnessFactor, .28, uSoak); diffuseColor.rgb *= mix(1., .72, uSoak);', fragHead: 'uniform float uSoak;', uniforms: { uSoak: this.soak ||= { value: 0 } } }); } } });
    this.lod(0); this.mixer = new THREE.AnimationMixer(this.model); this.act = {}; for (const n in clips) { const k = this.mixer.clipAction(clips[n]); k.enabled = true; k.setEffectiveWeight(0); this.act[n] = k; } this.cur = null; this.once = null; this.hidden = false; this.look = { yaw: 0, pitch: 0 };
  }
  lod(i) { if (this.lodN === i || !this.lods[1].length) return; this.lodN = i; this.lods[0].forEach(m => m.visible = i === 0); this.lods[1].forEach(m => m.visible = i === 1); }
  play(name, fade = .22, speed = 1) { const n = this.act[name]; if (!n) return; if (this.cur !== n) { n.reset(); n.setLoop(THREE.LoopRepeat, Infinity); n.setEffectiveWeight(1); n.play(); if (this.cur) { this.cur.crossFadeTo(n, fade, false); } this.cur = n; this.curName = name; } n.timeScale = speed; }
  // play a clip once over the current one, then return
  shot(name, o = {}) { const n = this.act[name]; if (!n) return 0; this.once?.stop(); n.reset(); n.setLoop(THREE.LoopOnce, 1); n.clampWhenFinished = !!o.hold; n.timeScale = o.speed || 1; n.setEffectiveWeight(1); n.fadeIn(o.fade ?? .12); n.play(); this.once = n; const dur = n.getClip().duration / n.timeScale; this.onceEnd = this.mixer.time + dur - (o.out ?? .18); this.onceHold = !!o.hold; if (this.cur) this.cur.setEffectiveWeight(.001); return dur; }
  update(dt) {
    if (this.once && !this.onceHold && this.mixer.time > this.onceEnd) { this.once.fadeOut(.2); this.cur?.setEffectiveWeight(1); this.cur?.fadeIn(.2); this.once = null; } this.mixer.update(dt);
    const s = this.bones.spine_03, h = this.bones.head; if (this.look.on && h && s) { const y = Math.max(-1.1, Math.min(1.1, this.look.yaw)), p = Math.max(-.8, Math.min(.8, this.look.pitch)); this.turn(s, y * .3, p * .25); this.turn(h, y * .5, p * .5); } if (this.hidden && h) h.scale.setScalar(1e-4); else if (h) h.scale.setScalar(1);
  }
  turn(bone, yaw, pitch) { bone.parent.getWorldQuaternion(qp); this.root.getWorldQuaternion(q2); q.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); q.premultiply(q2).multiply(q2.invert()); q2.copy(qp).invert(); bone.quaternion.premultiply(q2.multiply(q).multiply(qp)); }
  // bend one arm so the hand reaches a world point. pole: which way the elbow points (world)
  reach(side, target, pole, w = 1, handQ = null) {
    const U = this.bones['upperarm_' + side], F = this.bones['lowerarm_' + side], H = this.bones['hand_' + side]; if (!U || !F || !H || w <= 0) return; U.updateWorldMatrix(true, true); a.setFromMatrixPosition(U.matrixWorld); b.setFromMatrixPosition(F.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); const l1 = a.distanceTo(b), l2 = b.distanceTo(c); d.copy(target).sub(a); let D = d.length(); D = Math.min(D, (l1 + l2) * .995); d.normalize();
    const k = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), ang = Math.acos(Math.max(-1, Math.min(1, k))); e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); const elbow = d.clone().multiplyScalar(Math.cos(ang) * l1).addScaledVector(e, Math.sin(ang) * l1).add(a), goal = d.clone().multiplyScalar(D).add(a);
    this.aim(U, a, b, elbow, w); F.updateWorldMatrix(true, true); b.setFromMatrixPosition(F.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); this.aim(F, b, c, goal, w); if (handQ) { H.parent.updateWorldMatrix(true, false); H.parent.getWorldQuaternion(qp); q.copy(qp).invert().multiply(handQ); H.quaternion.slerp(q, w); } H.updateWorldMatrix(true, true);
  }
  aim(bone, from, to, want, w) { const v0 = to.clone().sub(from).normalize(), v1 = want.clone().sub(from).normalize(); q.setFromUnitVectors(v0, v1); bone.parent.getWorldQuaternion(qp); q2.copy(qp).invert().multiply(q).multiply(qp); const t = bone.quaternion.clone().premultiply(q2); bone.quaternion.slerp(t, w); bone.updateWorldMatrix(false, true); }
  hold(obj, side = 'r') { const h = this.bones['hand_' + side]; if (h) h.add(obj); }
}
