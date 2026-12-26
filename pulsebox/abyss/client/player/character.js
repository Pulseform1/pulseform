// A person: skinned model, shared animation clips with cross-fades, arm reach (IK) and things held in the hand.
import * as THREE from 'three';
import { patch } from '../render/materials.js';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion();
let CLIPS = null;
export async function loadClips(assets) { if (!CLIPS) { const g = await assets.model('anims'); CLIPS = Object.fromEntries(g.animations.map(c => [c.name, c])); } return CLIPS; }
export class Character {
  constructor(gltf, clips, o = {}) {
    this.o = o; this.saved = new Map(); this.root = new THREE.Group(); this.model = o.clone ? o.clone(gltf.scene) : gltf.scene; this.root.add(this.model); this.bones = {}; this.lods = [[], []]; this.model.traverse(n => { if (n.isBone) this.bones[n.name] = n; if (n.isSkinnedMesh) { n.frustumCulled = false; n.castShadow = true; n.receiveShadow = true; const l = /_LOD1/.test(n.name) || /_LOD1/.test(n.parent?.name || '') ? 1 : 0; this.lods[l].push(n); for (const m of [].concat(n.material)) { if (m.transparent) { m.transparent = false; m.alphaTest = m.alphaTest || .4; } patch(m, { wet: false, fragRough: 'roughnessFactor = mix(roughnessFactor, .28, uSoak); diffuseColor.rgb *= mix(1., .72, uSoak);', fragHead: 'uniform float uSoak, uFP;', ...(/hair|eye|lash|brow/i.test(m.name) ? { fragColor: 'if (uFP > 0.) discard;' } : {}), uniforms: { uSoak: this.soak ||= { value: 0 }, uFP: this.fp ||= { value: 0 } } }); /* uFP: first person, no hair or eyes in front of the camera (they still cast a shadow) */ } } });
    this.grips = { l: this.model.getObjectByName('grip_l'), r: this.model.getObjectByName('grip_r') }; this.fist = { l: {}, r: {} }; for (const t of clips.drive?.tracks || []) { const m = /^((?:thumb|index|middle|ring|pinky)_0\d_([lr]))\.quaternion$/.exec(t.name); if (m && this.bones[m[1]]) this.fist[m[2]][m[1]] = new THREE.Quaternion().fromArray(t.values).normalize(); }   // closed hands, from the clip that holds a wheel
    this.lod(0); this.mixer = new THREE.AnimationMixer(this.model); this.act = {}; for (const n in clips) { const k = this.mixer.clipAction(clips[n]); k.enabled = true; k.setEffectiveWeight(0); this.act[n] = k; } this.cur = null; this.once = null; this.hidden = false; this.look = { yaw: 0, pitch: 0 };
  }
  lod(i) { if (this.lodN === i || !this.lods[1].length) return; this.lodN = i; this.lods[0].forEach(m => m.visible = i === 0); this.lods[1].forEach(m => m.visible = i === 1); }
  play(name, fade = .22, speed = 1) { const n = this.act[name]; if (!n) return; if (this.cur !== n) { n.reset(); n.setLoop(THREE.LoopRepeat, Infinity); n.setEffectiveWeight(1); n.play(); if (this.cur) { this.cur.crossFadeTo(n, fade, false); } this.cur = n; this.curName = name; } n.timeScale = speed; }
  // play a clip once over the current one, then return
  shot(name, o = {}) { const n = this.act[name]; if (!n) return 0; this.once?.stop(); n.reset(); n.setLoop(THREE.LoopOnce, 1); n.clampWhenFinished = !!o.hold; n.timeScale = o.speed || 1; n.setEffectiveWeight(1); n.fadeIn(o.fade ?? .12); n.play(); this.once = n; const dur = n.getClip().duration / n.timeScale; this.onceEnd = this.mixer.time + dur - (o.out ?? .18); this.onceHold = !!o.hold; if (this.cur) this.cur.setEffectiveWeight(.001); return dur; }
  // Anything that bends a bone by hand calls touch first. The mixer only rewrites bones whose clip value changed, so without this a still clip would let small bends pile up
  touch(b) { if (b && !this.saved.has(b)) this.saved.set(b, (b.userData.q0 ||= new THREE.Quaternion()).copy(b.quaternion)); }
  update(dt) {
    for (const [b, k] of this.saved) b.quaternion.copy(k); this.saved.clear();
    if (this.once && !this.onceHold && this.mixer.time > this.onceEnd) { this.once.fadeOut(.2); this.cur?.setEffectiveWeight(1); this.cur?.fadeIn(.2); this.once = null; } this.mixer.update(dt);
    const s = this.bones.spine_03, h = this.bones.head; if (this.look.on && h && s) { const y = Math.max(-1.1, Math.min(1.1, this.look.yaw)), p = Math.max(-.8, Math.min(.8, this.look.pitch)); this.turn(s, y * .3, p * .25); this.turn(h, y * .5, p * .5); } if (this.hidden && h) h.scale.setScalar(1e-4); else if (h) h.scale.setScalar(1);
  }
  turn(bone, yaw, pitch) { this.touch(bone); bone.parent.getWorldQuaternion(qp); this.root.getWorldQuaternion(q2); q.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); q.premultiply(q2).multiply(q2.invert()); q2.copy(qp).invert(); bone.quaternion.premultiply(q2.multiply(q).multiply(qp)); }
  // bend one arm so the hand reaches a world point. pole: which way the elbow points (world)
  reach(side, target, pole, w = 1, handQ = null) {
    const U = this.bones['upperarm_' + side], F = this.bones['lowerarm_' + side], H = this.bones['hand_' + side]; if (!U || !F || !H || w <= 0) return; U.updateWorldMatrix(true, true); a.setFromMatrixPosition(U.matrixWorld); b.setFromMatrixPosition(F.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); const l1 = a.distanceTo(b), l2 = b.distanceTo(c); d.copy(target).sub(a); let D = d.length(); D = Math.min(D, (l1 + l2) * .995); d.normalize();
    const k = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), ang = Math.acos(Math.max(-1, Math.min(1, k))); e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); const elbow = d.clone().multiplyScalar(Math.cos(ang) * l1).addScaledVector(e, Math.sin(ang) * l1).add(a), goal = d.clone().multiplyScalar(D).add(a);
    this.aim(U, a, b, elbow, w); F.updateWorldMatrix(true, true); b.setFromMatrixPosition(F.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); this.aim(F, b, c, goal, w); if (handQ) { this.touch(H); H.parent.updateWorldMatrix(true, false); H.parent.getWorldQuaternion(qp); q.copy(qp).invert().multiply(handQ); H.quaternion.slerp(q, w); } H.updateWorldMatrix(true, true);
  }
  aim(bone, from, to, want, w) { this.touch(bone); const v0 = to.clone().sub(from).normalize(), v1 = want.clone().sub(from).normalize(); q.setFromUnitVectors(v0, v1); bone.parent.getWorldQuaternion(qp); q2.copy(qp).invert().multiply(q).multiply(qp); const t = bone.quaternion.clone().premultiply(q2); bone.quaternion.slerp(t, w); bone.updateWorldMatrix(false, true); }
  // close a hand round a bar at a point. axis: along the bar, from the index finger's side to the little finger's side (world)
  // The bar goes through the grip marker in the palm. The wrist follows the forearm as far as a wrist can; the rest of the angle lies across the palm.
  grab(side, point, axis, pole, w = 1, curl = 1, stretch = .06) {
    const B = this.bones, H = B['hand_' + side], F = B['lowerarm_' + side], S = B['upperarm_' + side], G = this.grips?.[side]; if (!H || !F || !S || !G || w <= .02) return; const V = () => new THREE.Vector3(), at = o => V().setFromMatrixPosition(o.matrixWorld), y = axis.clone().normalize().negate(), gi = G.quaternion.clone().invert(), gy = V().set(0, 1, 0).applyQuaternion(G.quaternion), sh = at(S), len = sh.distanceTo(at(F)) + at(F).distanceTo(at(H)), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), M = new THREE.Matrix4();
    let f = point.clone().sub(sh).addScaledVector(pole, -.18).normalize(); const spot = V();
    for (let i = 0; i < 3; i++) {
      const z = f.clone().addScaledVector(y, -f.dot(y)).normalize(), x = V().crossVectors(y, z); Q.setFromRotationMatrix(M.makeBasis(x, y, z)).multiply(gi);   /* hand squarely on the bar */
      { /* straight wrist, rolled so the marker's axis leans the way the bar does */ const up = y.clone().addScaledVector(f, -y.dot(f)); if (up.lengthSq() < .02) up.addScaledVector(V().set(0, 1, 0), .3); up.addScaledVector(f, -up.dot(f)).normalize(); const X = V().crossVectors(f, up), roll = new THREE.Quaternion().setFromAxisAngle(V().set(0, 1, 0), Math.atan2(gy.x, gy.z)); Q0.setFromRotationMatrix(M.makeBasis(X, f, up)).multiply(roll.invert()); if (Q0.dot(Q) < 0) Q0.set(-Q0.x, -Q0.y, -Q0.z, -Q0.w); }
      const a = Q0.angleTo(Q), k = a > .62 ? .62 / a : 1; Q0.slerp(Q, k); spot.copy(G.position).applyQuaternion(Q0).negate().add(point);
      if (i === 0) { const d = spot.distanceTo(sh) - len * .985; if (d > 0 && stretch) { this.shift(side, spot.clone().sub(sh).normalize().multiplyScalar(Math.min(d, stretch))); sh.copy(at(S)); } }
      this.reach(side, spot, pole, w, Q0); f = at(H).sub(at(F)).normalize();
    }
    const fist = this.fist[side]; for (const n in fist) { this.touch(B[n]); B[n].quaternion.slerp(fist[n], w * curl); } H.updateWorldMatrix(false, true);
  }
  // diving gear: pieces named after the bone they sit on. Hidden until worn
  equip(scene) {
    if (this.kit) return []; this.kit = { mask: [], fins: [] }; const out = [];
    for (const p of scene.children) { const m = /^gear_(mask|fin)_(head|foot_l|foot_r)$/.exec(p.name), b = m && this.bones[m[2]]; if (!b) continue; const o = p.clone(true); o.visible = false; o.traverse(c => { if (c.isMesh) { c.castShadow = !c.material.transparent; c.receiveShadow = true; patch(c.material, { wet: false }); } }); b.add(o); this.kit[m[1] === 'mask' ? 'mask' : 'fins'].push(o); out.push(o); } return out;
  }
  worn(mask, fins) { const k = this.kit; if (!k) return; for (const o of k.mask) o.visible = mask; for (const o of k.fins) o.visible = fins; }
  // move a shoulder by a world offset
  shift(side, off) { const o = this.bones['clavicle_' + side]; if (!o) return; o.userData.rest ||= o.position.clone(); o.parent.getWorldQuaternion(qp); o.parent.getWorldScale(b); o.position.add(off.applyQuaternion(qp.invert()).multiplyScalar(1 / (b.x || 1))); o.userData.off = true; o.updateWorldMatrix(false, true); }
  // first person: put the head where the camera is, whatever the pose, with the body a little behind it. level: keep the feet on the ground
  wear(cam, back, level) { const h = this.bones.head; if (!h) return; this.root.updateMatrixWorld(true); a.setFromMatrixPosition(h.matrixWorld); a.subVectors(cam, a).add(back); if (level) a.y = 0; this.root.position.add(a); this.root.updateMatrixWorld(true); }
  // bring a shoulder forward so the arm can reach what the camera wants to see
  lean(side, dir, m) { const o = this.bones['clavicle_' + side]; if (!o) return; const r = o.userData.rest ||= o.position.clone(); if (!m) { if (o.userData.off) { o.position.copy(r); o.userData.off = false; } return; } o.parent.getWorldQuaternion(qp); o.parent.getWorldScale(b); o.position.copy(r).add(a.copy(dir).applyQuaternion(qp.invert()).multiplyScalar(m / (b.x || 1))); o.userData.off = true; o.updateWorldMatrix(false, true); }
  // stretch the legs out in front when the floor is higher than a chair would have it
  feet(axis, th, ca) { for (const o of ['l', 'r']) { this.spin(this.bones['thigh_' + o], axis, th); this.spin(this.bones['calf_' + o], axis, ca); this.spin(this.bones['foot_' + o], axis, -(th + ca) * .55); } }
  // where the soles are, for the soft dark under them. y: the ground it stands on
  soles(out, y, on) { ['l', 'r'].forEach((o, i) => { const F = this.bones['foot_' + o], T = this.bones['ball_' + o], A = out[i * 2], B = out[i * 2 + 1]; if (!F || !T || !on) { A.w = 0; return; } a.setFromMatrixPosition(F.matrixWorld); b.setFromMatrixPosition(T.matrixWorld); const lift = Math.min(a.y - .085, b.y - .02) - y; c.subVectors(b, a); A.set(a.x - c.x * .22, y, a.z - c.z * .22, Math.max(0, 1 - Math.max(0, lift) / .13)); B.set(b.x + c.x * .34, y, b.z + c.z * .34, 0); }); }
  spin(bone, axis, ang) { if (!bone) return; this.touch(bone); q.setFromAxisAngle(axis, ang); bone.parent.getWorldQuaternion(qp); q2.copy(qp).invert().multiply(q).multiply(qp); bone.quaternion.premultiply(q2); bone.updateWorldMatrix(false, true); }
  hold(obj, side = 'r') { const h = this.bones['hand_' + side]; if (h) h.add(obj); }
}
