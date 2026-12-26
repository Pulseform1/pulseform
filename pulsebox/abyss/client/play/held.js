// What is in the diver's hands: the camera rig with its lamp and strobes, or the scooter. The arms reach for it.
import * as THREE from 'three';
import { sea } from '../render/seamat.js'; import { damp, smooth } from '../../shared/rng.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
export class Held {
  constructor(G) { this.G = G; this.group = new THREE.Group(); G.R.scene.add(this.group); this.k = 0; this.lampPos = new THREE.Vector3(); this.camUp = false; this.turn = 0; }
  async load() { this.rig = await this.model('dive_camera', o => /screen/i.test(o.name) || /screen/i.test(o.material?.name || '')); this.scoot = await this.model('scooter'); }
  async model(id, isScreen) {
    try { const g = await this.G.assets.model(id), h = new THREE.Group(), at = {}; g.scene.updateMatrixWorld(true); const lod = g.scene.getObjectByName(id + '_LOD0'), seen = new Map(); g.scene.traverse(o => { if (!o.isMesh && o.name && !/_LOD/.test(o.name)) at[o.name] = { p: o.getWorldPosition(new THREE.Vector3()), q: o.getWorldQuaternion(new THREE.Quaternion()) }; }); const add = (o, box = h) => { o.updateMatrixWorld(true); o.traverse(c => { if (!c.isMesh) return; let m = seen.get(c.material); if (!m) { const s = isScreen?.(c); m = s ? sea({ color: new THREE.Color(0, 0, 0) }, { name: 'camscreen', glow: '#ffffff', level: .55, def: { EMAP: 1 }, uni: { emap: this.screen = { value: null } } }) : /glass|lens/i.test(c.material.name) ? sea({ color: new THREE.Color(.012, .02, .025) }, { name: 'lens', gloss: 1.4, near: 1 }) : sea(c.material, { name: id, gloss: .5, near: 1 }); seen.set(c.material, m); } const n = new THREE.Mesh(c.geometry, m); n.applyMatrix4(c.matrixWorld); n.frustumCulled = false; box.add(n); }); };
      add(lod || g.scene); for (const n of ['screen', 'prop']) { const o = g.scene.getObjectByName(n); if (!o || (lod && lod.getObjectById(o.id))) continue; if (n === 'prop') { const b = new THREE.Group(); b.position.copy(o.getWorldPosition(v)); add(o, b); for (const c of b.children) c.position.sub(b.position); h.add(b); this.prop = b; } else add(o); } h.visible = false; this.group.add(h); return { h, at }; } catch (x) { if (DEV) console.warn('no', id, x.message); return null; }
  }
  stow() { this.k = 0; }
  materials() { const s = new Set(); this.group.traverse(o => { if (o.isMesh) s.add(o.material); }); return s; }
  // the last picture on the little screen
  show(cv) { if (!this.screen) return; if (!this.st) { this.sc = document.createElement('canvas'); this.sc.width = 256; this.sc.height = 170; this.st = new THREE.CanvasTexture(this.sc); this.st.colorSpace = THREE.SRGBColorSpace; this.st.flipY = false; this.screen.value = this.st; } this.sc.getContext('2d').drawImage(cv, 0, 0, 256, 170); this.st.needsUpdate = true; }
  update(dt) {
    const G = this.G, P = G.player, cam = G.R.camera, swim = P.state === 'swim', sc = swim && P.scoot > .3 && this.scoot, third = P.tp > .5; this.k = damp(this.k, swim ? 1 : 0, 5, dt); this.camUp = G.photo.up; const up = G.photo.k; const lag = P.lag, t = G.clock, R = this.rig?.h, Z = this.scoot?.h; if (Z) { Z.visible = !!sc && this.k > .1; if (this.prop) this.prop.rotation.z += dt * 30 * P.scoot; }
    // first person: low in the view, a little behind the movement of the head. Raised: in front of the eyes, then out of the way
    const place = (h, x, y, z) => { if (third) { q.setFromEuler(e.set(-P.tilt, P.body, 0, 'YXZ')); h.position.copy(P.pos).add(v.set(0, -.10 + up * .20, .56 + up * .05).applyQuaternion(q)); h.quaternion.copy(q); } else { q.copy(cam.quaternion); v.set(x + lag.x * .5, y - (1 - this.k) * .5 + lag.y * .5 + Math.sin(t * 1.1) * .006 + Math.sin(P.kickT * 6.28) * .008 * Math.min(1, P.sp || 0), -z).applyQuaternion(q); h.position.copy(cam.position).add(v); h.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(e.set(lag.y * .8, Math.PI - lag.x * 1.2, lag.x * .6, 'YXZ'))); } h.updateMatrixWorld(true); };
    if (R) { R.visible = this.k > .05 && !sc && !(up > .85 && !third) && !P.dead; if (R.visible) place(R, .02 - up * .02, -.255 + up * .20, .47 - up * .16); } if (Z?.visible) place(Z, 0, -.30, .62);
    P.forward(w); if (R?.visible && this.rig.at.flash_l) this.lampPos.copy(this.rig.at.flash_l.p).applyMatrix4(R.matrixWorld); else this.lampPos.copy(P.camPos).addScaledVector(w, third ? P.cd + .2 : .2).add(v.set(0, -.12, 0)); if (G.photo.lamp && swim && third) G.halos.add(this.lampPos.x, this.lampPos.y, this.lampPos.z, .35, .5, .47, .4);
  }
  pose(c, P) {
    const h = this.scoot?.h.visible ? this.scoot : this.rig?.h.visible ? this.rig : null; if (!h || this.k < .3) { c.lean('l', w, 0); c.lean('r', w, 0); return; } const Y = P.tp > .5 ? P.body : P.yaw; P.forward(w); const near = P.tp < .5; c.lean('l', w, near ? .10 : 0); c.lean('r', w, near ? .10 : 0);
    for (const s of ['l', 'r']) { const a = h.at['hold_' + s]; if (!a) continue; v.copy(a.p).applyMatrix4(h.h.matrixWorld); const ax = new THREE.Vector3(0, -1, 0).applyQuaternion(a.q).applyQuaternion(h.h.quaternion), k = s === 'l' ? 1 : -1, pole = new THREE.Vector3(Math.cos(Y) * k * .75, -.62, -Math.sin(Y) * k * .75).normalize(); c.grab(s, v, ax, pole, this.k, .9, near ? .30 : .08); }
  }
}
