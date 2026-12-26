// The two people aboard. They live in the boat's frame, look at you when you come near, and talk.
import * as THREE from 'three';
import { Character } from '../player/character.js'; import { CREW } from '../../shared/data/story.js'; import { damp } from '../../shared/rng.js';
const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
export class Npcs {
  constructor(G) { this.G = G; this.n = {}; }
  async load() { const G = this.G; await Promise.all([['odessa', 'idle'], ['tobias', 'sit']].map(async ([id, clip]) => { try { const g = await G.assets.model('char_' + id), c = new Character(g, G.clips), a = G.sub.at[id]; c.inside(1); c.root.visible = false; G.R.scene.add(c.root); const y = Math.atan2(a.d.x, a.d.z); this.n[id] = { id, c, p: a.p.clone(), y0: y, yaw: y, clip, talking: 0 }; c.play(clip, 0); } catch (x) { if (DEV) console.warn('crew', id, x.message); } })); }
  update(dt) {
    const G = this.G, S = G.sub, near = G.camIn || G.R.camera.position.distanceTo(S.pos) < 24, L = S.local(G.player.camPos, v), lx = L.x, lz = L.z; for (const id in this.n) { const n = this.n[id]; n.c.root.visible = near; if (!near) continue; n.acc = (n.acc || 0) + dt; if (!G.camIn && n.acc < .06) continue; const t = n.acc; n.acc = 0; const d = Math.hypot(lx - n.p.x, lz - n.p.z), to = Math.atan2(lx - n.p.x, lz - n.p.z); let want = n.y0; if (id === 'odessa' && d < 3 && G.camIn) want = to; const da = Math.atan2(Math.sin(want - n.yaw), Math.cos(want - n.yaw)); n.yaw += da * Math.min(1, t * 3.5); n.c.root.position.copy(S.world(n.p, v)); n.c.root.quaternion.copy(S.quat).multiply(q.setFromEuler(e.set(0, n.yaw, 0, 'YXZ'))); n.c.lod(!G.camIn || G.R.q.lamps < 3 && d > 2.2 ? 1 : 0);
      n.c.look.on = d < 5 && G.camIn; if (n.c.look.on) { let k = to - n.yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); n.c.look.yaw = damp(n.c.look.yaw, Math.abs(k) < 1.7 ? k : 0, 4, t); n.c.look.pitch = 0; } if (id === 'odessa') n.c.play(n.talking > 0 ? 'talk' : d > 3.4 && n.c.act.fold_arms ? 'fold_arms' : 'idle', .4); else n.c.play(n.talking > 0 && n.c.act.sit_talk ? 'sit_talk' : 'sit', .4); n.talking = Math.max(0, n.talking - t); n.c.update(t); }
  }
  pos(id, o = new THREE.Vector3()) { const n = this.n[id], a = this.G.sub.at[id]; return this.G.sub.world(o.copy(n?.p || a?.p || o.set(0, 0, 4)), o); }
  lines(id) { const G = this.G, T = CREW[id], s = G.state; let L; if (!s.met[id]) { s.met[id] = true; L = T.first; } else { const l = s.flags.seen ? [...T.after, ...T.hello.slice(0, 2)] : G.R.light.night > .5 && Math.random() < .7 ? T.night : T.hello; this.i = ((this.i || 0) + 1) % l.length; L = [l[this.i]]; } if (this.n[id]) this.n[id].talking = 5; return { who: T, L }; }
}
